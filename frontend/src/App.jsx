import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import EscrowArtifact from './Escrow.json';
import './index.css';

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState('');
  const [escrows, setEscrows] = useState([]);
  
  // Form State
  const [freelancerAddress, setFreelancerAddress] = useState('');

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', () => window.location.reload());
    }
    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    }
  }, []);

  const handleAccountsChanged = async (accounts) => {
    if (accounts.length > 0) {
      setAccount(accounts[0]);
      if (provider) {
        setSigner(await provider.getSigner());
      }
    } else {
      setAccount('');
      setSigner(null);
    }
  };

  const connectMockWallet = async (isFreelancer = false) => {
    try {
      const jsonProvider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
      const privateKey = isFreelancer 
        ? '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d' 
        : '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
      const currentSigner = new ethers.Wallet(privateKey, jsonProvider);
      
      setProvider(jsonProvider);
      setSigner(currentSigner);
      setAccount(await currentSigner.getAddress());
    } catch (error) {
      console.error('Mock wallet connection failed:', error);
    }
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert('MetaMask is required to use this application.');
      return;
    }
    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      await browserProvider.send('eth_requestAccounts', []);
      const currentSigner = await browserProvider.getSigner();
      setProvider(browserProvider);
      setSigner(currentSigner);
      setAccount(await currentSigner.getAddress());
    } catch (error) {
      console.error('Wallet connection failed:', error);
    }
  };

  const createEscrow = async (e) => {
    e.preventDefault();
    if (!signer) return;
    try {
      const factory = new ethers.ContractFactory(
        EscrowArtifact.abi,
        EscrowArtifact.bytecode,
        signer
      );
      const contract = await factory.deploy(freelancerAddress);
      await contract.waitForDeployment();
      
      const address = await contract.getAddress();
      const newEscrow = {
        address,
        client: account,
        freelancer: freelancerAddress,
        amount: "0",
        state: 0 // Created
      };
      
      setEscrows([...escrows, newEscrow]);
      setFreelancerAddress('');
    } catch (error) {
      console.error('Escrow creation failed:', error);
      alert('Failed to deploy escrow');
    }
  };

  const loadEscrowDetails = async (address) => {
    if (!provider) return null;
    try {
      const contract = new ethers.Contract(address, EscrowArtifact.abi, provider);
      const client = await contract.client();
      const freelancer = await contract.freelancer();
      const amount = await contract.amount();
      const state = await contract.currentState();
      
      return { address, client, freelancer, amount: ethers.formatEther(amount), state: Number(state) };
    } catch (error) {
      console.error("Failed to load details for", address, error);
      return null;
    }
  };

  const updateEscrowState = async (address) => {
    const details = await loadEscrowDetails(address);
    if (details) {
      setEscrows(escrows.map(e => e.address === address ? details : e));
    }
  };

  const deposit = async (address, amount) => {
    if (!signer) return;
    try {
      const contract = new ethers.Contract(address, EscrowArtifact.abi, signer);
      const tx = await contract.deposit({ value: ethers.parseEther(amount) });
      await tx.wait();
      await updateEscrowState(address);
    } catch (error) {
      console.error(error);
      alert("Deposit failed");
    }
  };

  const submitWork = async (address) => {
    if (!signer) return;
    try {
      const contract = new ethers.Contract(address, EscrowArtifact.abi, signer);
      const tx = await contract.submitWork();
      await tx.wait();
      await updateEscrowState(address);
    } catch (error) {
      console.error(error);
      alert("Submit work failed");
    }
  };

  const approveWork = async (address) => {
    if (!signer) return;
    try {
      const contract = new ethers.Contract(address, EscrowArtifact.abi, signer);
      const tx = await contract.approveWork();
      await tx.wait();
      await updateEscrowState(address);
    } catch (error) {
      console.error(error);
      alert("Approve work failed");
    }
  };

  const states = ['Created', 'Funded', 'Work Submitted', 'Completed', 'Refunded'];

  return (
    <div className="container">
      <header>
        <h1>Web3 Freelance Escrow</h1>
        {account ? (
          <div style={{display: 'flex', gap: '10px', alignItems: 'center'}}>
            <div className="status-badge status-2">Connected: {account.slice(0,6)}...{account.slice(-4)}</div>
            <button className="btn btn-outline" style={{padding: '0.2rem 0.5rem', fontSize: '0.8rem'}} onClick={() => {setAccount(''); setSigner(null);}}>Disconnect</button>
          </div>
        ) : (
          <div style={{display: 'flex', gap: '10px'}}>
            <button className="btn" onClick={connectWallet}>Connect MetaMask</button>
            <button className="btn btn-outline" onClick={() => connectMockWallet(false)}>Mock Client</button>
            <button className="btn btn-outline" onClick={() => connectMockWallet(true)}>Mock Freelancer</button>
          </div>
        )}
      </header>
      
      {account && (
        <div className="glass-panel">
          <h2 className="section-title">Create New Escrow</h2>
          <form onSubmit={createEscrow}>
            <div className="form-group">
              <label>Freelancer Address</label>
              <input 
                type="text" 
                placeholder="0x..." 
                value={freelancerAddress}
                onChange={e => setFreelancerAddress(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-success">Deploy Contract</button>
          </form>
        </div>
      )}

      {escrows.length > 0 && (
        <div>
          <h2 className="section-title">Active Escrows</h2>
          <div className="grid">
            {escrows.map((escrow) => (
              <div key={escrow.address} className="glass-panel escrow-card">
                <h3>Escrow Details</h3>
                <p><strong>Contract:</strong> {escrow.address.slice(0,8)}...{escrow.address.slice(-6)}</p>
                <p><strong>Client:</strong> {escrow.client.toLowerCase() === account.toLowerCase() ? 'You' : escrow.client.slice(0,6)+'...'}</p>
                <p><strong>Freelancer:</strong> {escrow.freelancer.toLowerCase() === account.toLowerCase() ? 'You' : escrow.freelancer.slice(0,6)+'...'}</p>
                <p><strong>Amount:</strong> {escrow.amount} ETH</p>
                
                <div style={{ marginTop: '1rem', marginBottom: '1rem' }}>
                  <span className={`status-badge status-${escrow.state}`}>
                    {states[escrow.state]}
                  </span>
                </div>

                <div className="actions">
                  {escrow.state === 0 && escrow.client.toLowerCase() === account.toLowerCase() && (
                    <button className="btn" onClick={() => deposit(escrow.address, "1")}>Deposit 1 ETH</button>
                  )}
                  {escrow.state === 1 && escrow.freelancer.toLowerCase() === account.toLowerCase() && (
                    <button className="btn btn-outline" onClick={() => submitWork(escrow.address)}>Submit Work</button>
                  )}
                  {escrow.state === 2 && escrow.client.toLowerCase() === account.toLowerCase() && (
                    <button className="btn btn-success" onClick={() => approveWork(escrow.address)}>Approve & Release</button>
                  )}
                  {/* Provide refresh button */}
                  <button className="btn btn-outline" onClick={() => updateEscrowState(escrow.address)}>Refresh</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
