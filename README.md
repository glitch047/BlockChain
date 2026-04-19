# Web3 Freelance Escrow

This completely decentralized Web3 application allows clients and freelancers to securely manage funds via Ethereum Smart Contracts.

## What This Is
This project acts as an automated, trustless escrow service. Imagine a client has agreed to pay a freelancer for a job. Instead of hoping the client actually pays, or the client hoping the freelancer actually finishes the work, they use this platform:
1. The **Client** deploys a smart contract and inputs the freelancer's wallet address.
2. The **Client** deposits the agreed-upon funds into the Smart Contract. The funds are locked safely on the blockchain.
3. The **Freelancer** finishes their task and clicks submit work.
4. The **Client** reviews and approves the work, triggering the Smart Contract to instantly release the funds to the freelancer's wallet.

## Languages & Technologies Used

- **Solidity (Smart Contract Logic):** Used for writing the core programmatic rules. It dictates the boundaries of the escrow, enforcing exactly *how* and *when* Ethereum balances holding funds are moved.
- **JavaScript / Node.js (Backend Environment):** Powers Hardhat, which executes the initial compilation workflows and provides the local testnet blockchain Node mirroring the environment of Ethereum.
- **React + Vite (Frontend Application):** Used to produce a dynamic, seamless Single Page Application allowing ordinary users to execute complex blockchain requests through beautiful click interactions.
- **Vanilla CSS:** Utilized to craft a premium, dark-mode visual interface emphasizing robust web standards over framework lock-ins.
- **Ethers.js (Web3 Integration):** The crucial JavaScript library communicating between the React state logic and the Ethereum smart contract logic.

## Which File Contains What

### Smart Contract Ecosystem (`blockchain/`)
* **`blockchain/contracts/Escrow.sol`**: The core logic file. Contains all state management, restriction modifiers, definitions, and native fund transfer commands for the escrow protocol.
* **`blockchain/test/Escrow.js`**: Contains Mocha/Chai integration integration tests. These files rapidly instantiate and test every conceivable workflow against the Escrow contract guaranteeing robust architecture behavior prior to physical deployments. 
* **`blockchain/hardhat.config.js`**: Specifies framework versions and chain implementations (establishing local nodes or mapping to Sepolia).

### Web App Architecture (`frontend/`)
* **`frontend/src/App.jsx`**: The fundamental hub for the entire application. It coordinates wallet connection handling, renders UI components seamlessly updates arrays depending on block state updates, and explicitly bridges buttons to explicit Smart Contract states via `ethers.js`. 
* **`frontend/src/index.css`**: Defines all visual design elements, modern frosted-glass textures, typography, and conditional status-badge formatting.
* **`frontend/src/Escrow.json`**: The Application Binary Interface (ABI) and deployable Bytecode. This JSON block acts as an active translation manual telling `ethers.js` exactly how to formulate hexadecimal scripts the Ethereum Virtual Machine recognizes.

## Deep Dive: Smart Contracts

### What Contracts Were Made?
Only one core contract architecture was written for this project: **`Escrow.sol`**. 

Instead of maintaining one huge universal "Escrow Hub" mapping thousands of simultaneous jobs together, this architecture takes an innovative deployment approach. **Every individual freelance agreement deploys a brand new, completely sovereign, independently hosted `Escrow` smart contract**. The frontend dynamically registers these deployments locally and tracks them. 

### How It Was Made
The contract was securely constructed prioritizing strict state control utilizing EVM enumerations and modifiers.

It utilizes five explicit cryptographic states restricting behavioral logic:
1. `Created`: Contract initialized pointed at physical user signatures.
2. `Funded`: The moment the Client locks in the ETH balance natively locking the contract via `inState(State.Funded)` validation scopes.
3. `WorkSubmitted`: A ping from the freelancer unlocking the final administrative phase.
4. `Completed`: Client hits approve executing a strict `.transfer(amount)` payout to the freelancer.
5. `Refunded`: Edge case return mechanism if work isn't executed.

### How It Is Being Used
The contract is actively orchestrated by the frontend web interface utilizing standard Web3 connection paradigms inside `App.jsx`. 

When a Client inputs an address into "Create New Escrow", `ethers.js` uses `Escrow.json` Bytecode to initiate a physical transaction that writes the entire `Escrow.sol` architecture directly into the EVM. The network returns the address housing that fresh logic. 

Whenever the client clicks "Deposit," the javascript packages ETH directly to that contract's address pointing explicitly to the `deposit()` memory slot identified in the ABI. The contract intercepts the call, assesses the modifier logic (`onlyClient`, `inState`), evaluates the value attached, transitions state to `Funded`, and holds the ETH hostage. Ultimately, when approval invokes the `approveWork()` pointer, the contract itself generates an internal decentralized instruction to drain its entire temporary balance safely into the registered Freelancer's immutable wallet array!
