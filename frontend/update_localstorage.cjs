const fs = require('fs');
const path = require('path');

const baseDir = 'D:/Work Space/pdd/Smartqueue/frontend/src';

const ownerFiles = [
    'pages/OwnerDashboard.jsx',
    'pages/owner/Dashboard.jsx',
    'pages/owner/Reports.jsx',
    'pages/owner/QueueManagement.jsx',
    'pages/owner/CreateQueue.jsx',
    'components/owner/OwnerLayout.jsx',
    'pages/owner/ProfileSettings.jsx',
    'api/qrApi.js'
];

const customerFiles = [
    'pages/CustomerJoinQueue.jsx',
    'pages/CustomerDashboard.jsx'
];

ownerFiles.forEach(file => {
    const fullPath = path.join(baseDir, file);
    if (fs.existsSync(fullPath)) {
        let content = fs.readFileSync(fullPath, 'utf8');
        content = content.replace(/localStorage\.getItem\('user'\)/g, "localStorage.getItem('ownerUser')");
        content = content.replace(/localStorage\.removeItem\('user'\)/g, "localStorage.removeItem('ownerUser')");
        content = content.replace(/localStorage\.getItem\('token'\)/g, "localStorage.getItem('ownerToken')");
        content = content.replace(/localStorage\.removeItem\('token'\)/g, "localStorage.removeItem('ownerToken')");
        fs.writeFileSync(fullPath, content);
    }
});

customerFiles.forEach(file => {
    const fullPath = path.join(baseDir, file);
    if (fs.existsSync(fullPath)) {
        let content = fs.readFileSync(fullPath, 'utf8');
        content = content.replace(/localStorage\.getItem\('user'\)/g, "localStorage.getItem('customerUser')");
        content = content.replace(/localStorage\.removeItem\('user'\)/g, "localStorage.removeItem('customerUser')");
        content = content.replace(/localStorage\.getItem\('token'\)/g, "localStorage.getItem('customerToken')");
        content = content.replace(/localStorage\.removeItem\('token'\)/g, "localStorage.removeItem('customerToken')");
        fs.writeFileSync(fullPath, content);
    }
});
