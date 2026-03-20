const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const dataPath = path.join(__dirname, 'data.json');

// Helper to read data
function readData() {
    if (!fs.existsSync(dataPath)) {
        return { users: [], transactions: [], idCounter: 1 };
    }
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

// Helper to write data
function writeData(data) {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf8');
}

// POST /api/accounts - Create a new account
app.post('/api/accounts', (req, res) => {
    const { name, type } = req.body;
    if (!name) return res.status(400).send('Name is required');
    
    let data = readData();
    const accountType = type || 'Savings';
    const newAccount = { id: data.idCounter++, name, type: accountType, balance: 0 };
    data.users.push(newAccount);
    
    // Add create transaction to log
    data.transactions.push({
        id: `TX-${Date.now()}`,
        type: 'Create Account',
        accountId: newAccount.id,
        amount: 0,
        name: newAccount.name,
        date: new Date().toISOString(),
        status: 'Completed'
    });
    
    writeData(data);
    res.status(201).json(newAccount);
});

// GET /api/accounts - Get all accounts
app.get('/api/accounts', (req, res) => {
    const data = readData();
    res.json(data.users);
});

// GET /api/transactions - Get all transactions
app.get('/api/transactions', (req, res) => {
    const data = readData();
    // Map transactions specifically for the frontend
    const mappedTxs = data.transactions.map(tx => ({
        id: tx.id,
        accountId: tx.accountId,
        accountName: tx.name || `ACC-${tx.accountId}`,
        type: tx.type === 'deposit' ? 'Deposit' : tx.type === 'withdraw' ? 'Withdrawal' : (tx.type === 'create' ? 'Create' : tx.type),
        amount: tx.amount,
        date: tx.date,
        status: tx.status || 'Completed'
    }));
    res.json(mappedTxs.sort((a, b) => new Date(b.date) - new Date(a.date)));
});

// GET /api/accounts/:id - Get a specific account
app.get('/api/accounts/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const data = readData();
    const account = data.users.find(a => a.id === id);
    if (!account) return res.status(404).send('Account not found');
    res.json(account);
});

// POST /api/accounts/deposit - Deposit money
app.post('/api/accounts/deposit', (req, res) => {
    const { id, amount } = req.body;
    if (!id || !amount || amount <= 0) return res.status(400).send('Valid ID and amount required');
    
    let data = readData();
    const account = data.users.find(a => a.id === id);
    if (!account) return res.status(404).send('Account not found');
    
    account.balance += amount;
    data.transactions.push({
        id: `TX-${Date.now()}`,
        accountId: account.id,
        name: account.name,
        type: 'deposit',
        amount: amount,
        date: new Date().toISOString(),
        status: 'Completed'
    });
    writeData(data);
    res.json(account);
});

// POST /api/accounts/withdraw - Withdraw money
app.post('/api/accounts/withdraw', (req, res) => {
    const { id, amount } = req.body;
    if (!id || !amount || amount <= 0) return res.status(400).send('Valid ID and amount required');
    
    let data = readData();
    const account = data.users.find(a => a.id === id);
    if (!account) return res.status(404).send('Account not found');
    if (account.balance < amount) return res.status(400).send('Insufficient funds');
    
    account.balance -= amount;
    data.transactions.push({
        id: `TX-${Date.now()}`,
        accountId: account.id,
        name: account.name,
        type: 'withdraw',
        amount: amount,
        date: new Date().toISOString(),
        status: 'Completed'
    });
    writeData(data);
    res.json(account);
});

app.listen(PORT, () => {
    console.log(`Mini Bank Dashboard running at http://localhost:${PORT}`);
});
