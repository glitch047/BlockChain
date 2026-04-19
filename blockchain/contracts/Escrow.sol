// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Escrow {
    address public client;
    address public freelancer;
    uint256 public amount;

    enum State { Created, Funded, WorkSubmitted, Completed, Refunded }
    State public currentState;

    event Funded(address indexed client, uint256 amount);
    event WorkSubmitted(address indexed freelancer);
    event Approved(address indexed client, uint256 amount);
    event Refunded(address indexed client, uint256 amount);

    modifier onlyClient() {
        require(msg.sender == client, "Only client can call this");
        _;
    }

    modifier onlyFreelancer() {
        require(msg.sender == freelancer, "Only freelancer can call this");
        _;
    }

    modifier inState(State _state) {
        require(currentState == _state, "Invalid state for this action");
        _;
    }

    constructor(address _freelancer) {
        client = msg.sender;
        freelancer = _freelancer;
        currentState = State.Created;
    }

    function deposit() external payable onlyClient inState(State.Created) {
        require(msg.value > 0, "Deposit amount must be > 0");
        amount = msg.value;
        currentState = State.Funded;
        emit Funded(msg.sender, msg.value);
    }

    function submitWork() external onlyFreelancer inState(State.Funded) {
        currentState = State.WorkSubmitted;
        emit WorkSubmitted(msg.sender);
    }

    function approveWork() external onlyClient inState(State.WorkSubmitted) {
        currentState = State.Completed;
        payable(freelancer).transfer(amount);
        emit Approved(msg.sender, amount);
    }

    function refund() external onlyClient inState(State.Funded) {
        // In a real scenario, this might need an arbitrator or timeline.
        // For simplicity, client can refund if work not yet submitted.
        currentState = State.Refunded;
        payable(client).transfer(amount);
        emit Refunded(msg.sender, amount);
    }
}
