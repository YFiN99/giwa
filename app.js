// Konfigurasi Alamat Kontrak
const TOKEN_ADDR = "0xAd0D8c372E72fF3e841cd42EC987ACCceC17de7a";
const SWAP_ADDR  = "0xf66A39a54A56E14F3fFb01107C884C326aAeF04e";
const POOL_ADDR  = "0x65C170a0E83910531813BC8e9DD5d54690a0EB38";

// ABI Ringkas (Fungsi yang dibutuhkan)
const erc20Abi = [
    "function approve(address spender, uint256 amount) public returns (bool)",
    "function balanceOf(address owner) view returns (uint256)"
];
const swapAbi  = ["function swapGiwaForToken() public payable"];
const poolAbi  = [
    "function addLiquidity(uint256 _tokenAmount) public payable",
    "function removeLiquidity(uint256 _lpAmount) public",
    "function balanceOf(address owner) view returns (uint256)"
];

let signer;
let swapContract, poolContract, tokenContract;

// 1. Inisialisasi & Koneksi Wallet
async function init() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            const provider = new ethers.BrowserProvider(window.ethereum);
            await provider.send("eth_requestAccounts", []);
            signer = await provider.getSigner();
            
            swapContract = new ethers.Contract(SWAP_ADDR, swapAbi, signer);
            poolContract = new ethers.Contract(POOL_ADDR, poolAbi, signer);
            tokenContract = new ethers.Contract(TOKEN_ADDR, erc20Abi, signer);
            
            const addr = await signer.getAddress();
            document.getElementById('connectBtn').innerText = "Connected: " + addr.substring(0, 6);
            document.getElementById('mainUI').style.display = 'block';
            document.getElementById('status').innerText = "Wallet Terhubung!";
            
            updateLPBalance(); // Update saldo LP saat konek
        } catch (err) {
            document.getElementById('status').innerText = "Koneksi Dibatalkan.";
        }
    } else {
        alert("Pasang Metamask!");
    }
}

// 2. Update Saldo LP di Tampilan
async function updateLPBalance() {
    try {
        const addr = await signer.getAddress();
        const balance = await poolContract.balanceOf(addr);
        document.getElementById('lpBalance').innerText = ethers.formatEther(balance) + " G-LP";
    } catch (err) {
        console.error("Gagal ambil saldo LP", err);
    }
}

// 3. Logika Fitur SWAP
async function doSwap() {
    const val = document.getElementById('swapAmount').value;
    if (!val) return;
    try {
        document.getElementById('status').innerText = "Memproses Swap...";
        const tx = await swapContract.swapGiwaForToken({ value: ethers.parseEther(val) });
        await tx.wait();
        document.getElementById('status').innerText = "Swap Berhasil!";
    } catch (err) { document.getElementById('status').innerText = "Swap Gagal: " + (err.reason || "Error"); }
}

// 4. Logika Fitur POOL (Approve)
async function doApprove() {
    const tokenVal = document.getElementById('poolTokenAmount').value;
    if (!tokenVal) return;
    try {
        document.getElementById('status').innerText = "Menunggu Approve...";
        const tx = await tokenContract.approve(POOL_ADDR, ethers.parseEther(tokenVal));
        await tx.wait();
        document.getElementById('status').innerText = "Approve Berhasil! Lanjut Supply.";
        document.getElementById('approveBtn').style.display = 'none';
        document.getElementById('supplyBtn').style.display = 'block';
    } catch (err) { document.getElementById('status').innerText = "Approve Gagal."; }
}

// 5. Logika Fitur POOL (Supply)
async function doSupply() {
    const giwaVal = document.getElementById('poolGiwaAmount').value;
    const tokenVal = document.getElementById('poolTokenAmount').value;
    try {
        document.getElementById('status').innerText = "Menambahkan Likuiditas...";
        const tx = await poolContract.addLiquidity(ethers.parseEther(tokenVal), { value: ethers.parseEther(giwaVal) });
        await tx.wait();
        document.getElementById('status').innerText = "Likuiditas Berhasil!";
        updateLPBalance();
        document.getElementById('supplyBtn').style.display = 'none';
        document.getElementById('approveBtn').style.display = 'block';
    } catch (err) { document.getElementById('status').innerText = "Supply Gagal."; }
}

// 6. Logika Fitur POOL (Remove/Tarik)
async function doRemoveLiquidity() {
    const lpAmount = document.getElementById('lpAmountInput').value;
    if (!lpAmount) return;
    try {
        document.getElementById('status').innerText = "Menarik Likuiditas...";
        const tx = await poolContract.removeLiquidity(ethers.parseEther(lpAmount));
        await tx.wait();
        document.getElementById('status').innerText = "Likuiditas Berhasil Ditarik!";
        updateLPBalance();
    } catch (err) {
        document.getElementById('status').innerText = "Gagal Menarik Likuiditas.";
    }
}

// Event Listeners
document.getElementById('connectBtn').onclick = init;
document.getElementById('swapBtn').onclick = doSwap;
document.getElementById('approveBtn').onclick = doApprove;
document.getElementById('supplyBtn').onclick = doSupply;
document.getElementById('removeBtn').onclick = doRemoveLiquidity;