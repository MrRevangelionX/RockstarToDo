const bcrypt = require('bcrypt');

async function hash() {
    const Admin = await bcrypt.hash('admin123', 10);
    const Developer = await bcrypt.hash('H4ck1n6321$', 10);
    console.log('Admin:', Admin);
    console.log('Developer:', Developer);
}

hash();