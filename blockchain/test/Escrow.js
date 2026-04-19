const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Escrow Contract", function () {
    let Escrow;
    let escrow;
    let client;
    let freelancer;
    let otherAccount;
    const amount = ethers.parseEther("1.0");

    beforeEach(async function () {
        [client, freelancer, otherAccount] = await ethers.getSigners();
        Escrow = await ethers.getContractFactory("Escrow");
        escrow = await Escrow.deploy(freelancer.address);
    });

    it("Should set the correct client and freelancer", async function () {
        expect(await escrow.client()).to.equal(client.address);
        expect(await escrow.freelancer()).to.equal(freelancer.address);
    });

    it("Should allow client to deposit funds", async function () {
        await expect(escrow.connect(client).deposit({ value: amount }))
            .to.emit(escrow, "Funded")
            .withArgs(client.address, amount);

        expect(await escrow.currentState()).to.equal(1); // 1 = Funded
        expect(await escrow.amount()).to.equal(amount);
    });

    it("Should allow freelancer to submit work", async function () {
        await escrow.connect(client).deposit({ value: amount });
        
        await expect(escrow.connect(freelancer).submitWork())
            .to.emit(escrow, "WorkSubmitted")
            .withArgs(freelancer.address);

        expect(await escrow.currentState()).to.equal(2); // 2 = WorkSubmitted
    });

    it("Should allow client to approve work and release funds", async function () {
        await escrow.connect(client).deposit({ value: amount });
        await escrow.connect(freelancer).submitWork();

        const initialBalance = await ethers.provider.getBalance(freelancer.address);

        await expect(escrow.connect(client).approveWork())
            .to.emit(escrow, "Approved")
            .withArgs(client.address, amount);

        const finalBalance = await ethers.provider.getBalance(freelancer.address);
        expect(finalBalance - initialBalance).to.equal(amount);
        expect(await escrow.currentState()).to.equal(3); // 3 = Completed
    });

    it("Should error if non-client deposits", async function () {
        await expect(
            escrow.connect(otherAccount).deposit({ value: amount })
        ).to.be.revertedWith("Only client can call this");
    });
});
