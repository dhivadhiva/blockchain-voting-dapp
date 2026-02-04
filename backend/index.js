require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const morgan = require("morgan");
const { Web3 } = require("web3");
const artifact = require("./abi/Voting.json");
const abi = artifact.abi;


const app = express();
app.use(bodyParser.json());
app.use(morgan("dev"));

const web3 = new Web3(process.env.RPC_URL);

const ownerAccount = web3.eth.accounts.privateKeyToAccount(
  "0x" + process.env.OWNER_PRIVATE_KEY
);
web3.eth.accounts.wallet.add(ownerAccount);

const contract = new web3.eth.Contract(
  abi,
  process.env.CONTRACT_ADDRESS
);

/* ===================== ROUTES ===================== */

// Add candidate (OWNER ONLY)
app.post("/candidates", async (req, res) => {
  try {
    const { name } = req.body;

    const tx = await contract.methods
      .addCandidate(name)
      .send({ from: ownerAccount.address, gas: 300000 });

    res.json({ success: true, txHash: tx.transactionHash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all candidates
app.get("/candidates", async (req, res) => {
  try {
    const count = await contract.methods.getCandidatesCount().call();
    const candidates = [];

    for (let i = 0; i < count; i++) {
      const c = await contract.methods.getCandidate(i).call();
      candidates.push({
        id: i,
        name: c[0],
        votes: Number(c[1]),
      });
    }

    res.json(candidates);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vote
app.post("/vote", async (req, res) => {
  try {
    const { privateKey, candidateIndex } = req.body;

    const voter = web3.eth.accounts.privateKeyToAccount("0x" + privateKey);
    web3.eth.accounts.wallet.add(voter);

    const tx = await contract.methods.vote(candidateIndex).send({
      from: voter.address,
      gas: 200000,
    });

    res.json({ success: true, txHash: tx.transactionHash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get winner
app.get("/winner", async (req, res) => {
  try {
    const winner = await contract.methods.getWinner().call();
    res.json({ winner });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Backend running on port ${process.env.PORT}`);
});

