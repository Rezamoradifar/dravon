const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");
const { BaseError, ContractFunctionRevertedError, encodeErrorResult, zeroAddress } = require("viem");

const root = path.join(__dirname, "..");
const modules = new Map();

function load(file) {
  if (modules.has(file)) return modules.get(file);
  const compiled = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const resolve = (name) => name.startsWith("@/") ? load(name.slice(2) + ".ts") : require(name);
  new Function("exports", "require", compiled)(exports, resolve);
  modules.set(file, exports);
  return exports;
}

const { readLatestRoundWindow, readCurrentSdx, readUsdtAllowance, withCurrentRound, prepareGas, waitForV8Receipt } =
  load("lib/v8-transactions.ts");
const { FACTORY_ADDRESS, SDX_ADDRESS, USDT_ADDRESS } = load("contracts/addresses.ts");
const { weeklyProgressPercent } = load("lib/weekly-progress.ts");
const { roundWindowAbi } = load("contracts/roundWindowAbi.ts");

const first = "0x0000000000000000000000000000000000000001";
const second = "0x0000000000000000000000000000000000000002";
const owner = "0x0000000000000000000000000000000000000003";
const hash = "0x" + "1".repeat(64);

function revert(errorName) {
  return new BaseError("Gas estimation reverted", {
    cause: new ContractFunctionRevertedError({
      abi: roundWindowAbi,
      functionName: "begin",
      data: encodeErrorResult({ abi: roundWindowAbi, errorName }),
    }),
  });
}

test("round rotation retries preparation once at the new window and reads its USDT allowance", async () => {
  const resolved = [first, second];
  const calls = [];
  const client = {
    async readContract({ address, functionName, args }) {
      if (functionName === "getLatestWindow") {
        assert.equal(address, FACTORY_ADDRESS);
        return resolved.shift();
      }
      assert.equal(address, USDT_ADDRESS);
      assert.equal(functionName, "allowance");
      assert.deepEqual(args, [owner, second]);
      return 110n;
    },
  };
  const result = await withCurrentRound(client, async (window) => {
    calls.push(window);
    if (window === first) throw revert("OnlyLatestWindow");
    return readUsdtAllowance(client, owner, window);
  });
  assert.equal(result, 110n);
  assert.deepEqual(calls, [first, second]);
});

test("a non-rotation error is passed through without preparing a second transaction", async () => {
  let resolutions = 0;
  const client = {
    async readContract() {
      resolutions += 1;
      return first;
    },
  };
  const error = revert("UserNotFound");
  await assert.rejects(withCurrentRound(client, async () => { throw error; }), (caught) => caught === error);
  assert.equal(resolutions, 1);
});

test("an invalid round or a different SDX address blocks transaction preparation", async () => {
  await assert.rejects(readLatestRoundWindow({ readContract: async () => zeroAddress }), /window is unavailable/);
  const client = {
    readContract: async ({ address, functionName }) => {
      if (functionName === "getLatestWindow") return first;
      assert.equal(address, first);
      assert.equal(functionName, "sdx");
      return SDX_ADDRESS;
    },
  };
  assert.equal(await readCurrentSdx(client), SDX_ADDRESS);
  await assert.rejects(readCurrentSdx({
    readContract: async ({ functionName }) => functionName === "sdx" ? second : first,
  }), /unrecognized SDX/);
});

test("gas uses the live price and a 30% buffer, and includes the native payment in the balance check", async () => {
  const transaction = { address: first, abi: roundWindowAbi, functionName: "begin", args: [], value: 100_000n };
  const client = {
    getGasPrice: async () => 10n,
    getBalance: async () => 1_000_000n,
    estimateContractGas: async () => 50_000n,
  };
  assert.deepEqual(await prepareGas(client, owner, transaction), { gas: 65_000n, gasPrice: 10n });
  await assert.rejects(
    prepareGas({ ...client, getBalance: async () => 749_999n }, owner, transaction),
    /0\.000000000000000001 BNB/,
  );
  await assert.rejects(prepareGas({
    ...client,
    getBalance: async () => 0n,
    estimateContractGas: async () => assert.fail("empty wallet should be detected before estimation"),
  }, owner, transaction), /Insufficient BNB/);
});

test("a canceled wallet transaction cannot be reported as confirmed", async () => {
  const withReplacement = (reason) => ({
    waitForTransactionReceipt: async ({ onReplaced }) => {
      onReplaced({ reason });
      return { status: "success" };
    },
  });
  await assert.rejects(waitForV8Receipt(withReplacement("cancelled"), hash), /canceled or replaced/);
  assert.equal((await waitForV8Receipt(withReplacement("repriced"), hash)).status, "success");
});

test("weekly progress measures the next $250 milestone and respects raw caps and debt", () => {
  assert.equal(weeklyProgressPercent(125, 0n, 8, 250), 50);
  assert.equal(weeklyProgressPercent(375, 1n, 8, 250), 50);
  assert.equal(weeklyProgressPercent(700, 1n, 1, 250), 100);
  assert.equal(weeklyProgressPercent(2_100, 8n, 8, 250), 100);
  assert.equal(weeklyProgressPercent(700, 0n, 0, 250), 0);
});
