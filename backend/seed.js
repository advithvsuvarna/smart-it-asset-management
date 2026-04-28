const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Asset = require('./models/Asset');
const Software = require('./models/Software');
const License = require('./models/License');
const Vendor = require('./models/Vendor');
const Ticket = require('./models/Ticket');
const Notification = require('./models/Notification');
const AuditLog = require('./models/AuditLog');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected');

    // Clear existing data
    await User.deleteMany({});
    await Asset.deleteMany({});
    await Software.deleteMany({});
    await License.deleteMany({});
    await Vendor.deleteMany({});
    await Ticket.deleteMany({});
    await Notification.deleteMany({});
    await AuditLog.deleteMany({});

    // Create Users
    const users = await User.create([
      { name: 'Admin User', email: 'admin@example.com', password: 'admin123', role: 'Admin', department: 'IT' },
      { name: 'John Tech', email: 'tech@example.com', password: 'tech123', role: 'IT Technician', department: 'IT' },
      { name: 'Jane Viewer', email: 'viewer@example.com', password: 'viewer123', role: 'Viewer', department: 'HR' },
      { name: 'Bob Smith', email: 'bob@example.com', password: 'user123', role: 'Viewer', department: 'Finance' },
      { name: 'Alice Johnson', email: 'alice@example.com', password: 'user123', role: 'Viewer', department: 'Marketing' }
    ]);
    console.log('Users created');

    // Create Vendors
    const vendors = await Vendor.create([
      { vendorName: 'Dell Technologies', contactPerson: 'Mike Dell', email: 'sales@dell.com', phone: '1-800-DELL', website: 'https://dell.com' },
      { vendorName: 'Microsoft Corporation', contactPerson: 'Sarah Gates', email: 'sales@microsoft.com', phone: '1-800-MSFT', website: 'https://microsoft.com' },
      { vendorName: 'HP Inc', contactPerson: 'Tom HP', email: 'sales@hp.com', phone: '1-800-HP', website: 'https://hp.com' },
      { vendorName: 'Adobe Systems', contactPerson: 'Lisa Adobe', email: 'sales@adobe.com', phone: '1-800-ADOBE', website: 'https://adobe.com' },
      { vendorName: 'Cisco Systems', contactPerson: 'John Cisco', email: 'sales@cisco.com', phone: '1-800-CISCO', website: 'https://cisco.com' }
    ]);
    console.log('Vendors created');

    // Create Software
    const software = await Software.create([
      { softwareName: 'Windows 11 Pro', version: '22H2', vendor: 'Microsoft', category: 'Operating System', installationCount: 0 },
      { softwareName: 'Microsoft Office 365', version: '2023', vendor: 'Microsoft', category: 'Productivity', installationCount: 0 },
      { softwareName: 'Adobe Creative Cloud', version: '2024', vendor: 'Adobe', category: 'Productivity', installationCount: 0 },
      { softwareName: 'Google Chrome', version: '120', vendor: 'Google', category: 'Productivity', installationCount: 0 },
      { softwareName: 'Zoom', version: '5.16', vendor: 'Zoom', category: 'Productivity', installationCount: 0 },
      { softwareName: 'Slack', version: '4.35', vendor: 'Slack', category: 'Productivity', installationCount: 0 },
      { softwareName: 'Visual Studio Code', version: '1.85', vendor: 'Microsoft', category: 'Development', installationCount: 0 },
      { softwareName: 'Norton Antivirus', version: '2024', vendor: 'Norton', category: 'Security', installationCount: 0 }
    ]);
    console.log('Software created');

    // Create Assets (IT and Non-IT)
    const assets = await Asset.create([
      // IT Assets
      {
        assetName: 'Dell Latitude 5520',
        assetType: 'IT',
        category: 'Laptop',
        serialNumber: 'DL-2023-001',
        ipAddress: '192.168.1.101',
        macAddress: '00:1B:44:11:3A:B7',
        location: 'Office Floor 1',
        department: 'IT',
        purchaseDate: new Date('2023-01-15'),
        warrantyExpiry: new Date('2026-01-15'),
        vendor: vendors[0]._id,
        cost: 1200,
        status: 'Assigned',
        assignedTo: users[1]._id,
        assignedDate: new Date('2023-01-20'),
        createdBy: users[0]._id,
        installedSoftware: [software[0]._id, software[1]._id, software[3]._id],
        salvageValue: 200,
        usefulLife: 5
      },
      {
        assetName: 'HP EliteBook 840',
        assetType: 'IT',
        category: 'Laptop',
        serialNumber: 'HP-2023-002',
        ipAddress: '192.168.1.102',
        macAddress: '00:1B:44:11:3A:B8',
        location: 'Office Floor 2',
        department: 'HR',
        purchaseDate: new Date('2023-03-10'),
        warrantyExpiry: new Date('2026-03-10'),
        vendor: vendors[2]._id,
        cost: 1100,
        status: 'Assigned',
        assignedTo: users[2]._id,
        assignedDate: new Date('2023-03-15'),
        createdBy: users[0]._id,
        installedSoftware: [software[0]._id, software[1]._id]
      },
      {
        assetName: 'Dell OptiPlex 7090',
        assetType: 'IT',
        category: 'Desktop',
        serialNumber: 'DL-2023-003',
        ipAddress: '192.168.1.103',
        macAddress: '00:1B:44:11:3A:B9',
        location: 'Office Floor 1',
        department: 'Finance',
        purchaseDate: new Date('2023-02-20'),
        warrantyExpiry: new Date('2026-02-20'),
        vendor: vendors[0]._id,
        cost: 900,
        status: 'Assigned',
        assignedTo: users[3]._id,
        assignedDate: new Date('2023-02-25'),
        createdBy: users[0]._id,
        installedSoftware: [software[0]._id, software[1]._id, software[3]._id]
      },
      {
        assetName: 'HP LaserJet Pro',
        assetType: 'IT',
        category: 'Printer',
        serialNumber: 'HP-2023-004',
        ipAddress: '192.168.1.201',
        macAddress: '00:1B:44:11:3A:C1',
        location: 'Office Floor 1',
        department: 'IT',
        purchaseDate: new Date('2023-01-10'),
        warrantyExpiry: new Date('2025-01-10'),
        vendor: vendors[2]._id,
        cost: 450,
        status: 'Available',
        createdBy: users[0]._id
      },
      {
        assetName: 'Cisco Switch 2960',
        assetType: 'IT',
        category: 'Network Device',
        serialNumber: 'CS-2023-005',
        ipAddress: '192.168.1.1',
        macAddress: '00:1B:44:11:3A:D1',
        location: 'Server Room',
        department: 'IT',
        purchaseDate: new Date('2022-12-01'),
        warrantyExpiry: new Date('2025-12-01'),
        vendor: vendors[4]._id,
        cost: 800,
        status: 'Available',
        createdBy: users[0]._id
      },
      // Non-IT Assets
      {
        assetName: 'Executive Office Chair',
        assetType: 'Non-IT',
        category: 'Chair',
        serialNumber: 'CHAIR-2023-001',
        location: 'Office Floor 1 - Room 101',
        department: 'Management',
        purchaseDate: new Date('2023-01-05'),
        vendor: vendors[0]._id,
        cost: 350,
        status: 'Assigned',
        assignedTo: users[0]._id,
        maintenanceFrequency: 'Quarterly',
        nextMaintenanceDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
        lastMaintenanceDate: new Date('2023-10-01'),
        createdBy: users[0]._id,
        salvageValue: 50,
        usefulLife: 7
      },
      {
        assetName: 'Conference Table',
        assetType: 'Non-IT',
        category: 'Table',
        serialNumber: 'TABLE-2023-001',
        location: 'Conference Room A',
        department: 'General',
        purchaseDate: new Date('2023-02-15'),
        vendor: vendors[0]._id,
        cost: 800,
        status: 'Available',
        maintenanceFrequency: 'Yearly',
        nextMaintenanceDate: new Date('2024-02-15'),
        createdBy: users[0]._id,
        salvageValue: 100,
        usefulLife: 10
      },
      {
        assetName: 'Split AC 1.5 Ton',
        assetType: 'Non-IT',
        category: 'AC',
        serialNumber: 'AC-2023-001',
        location: 'Office Floor 2',
        department: 'IT',
        purchaseDate: new Date('2023-03-01'),
        vendor: vendors[2]._id,
        cost: 600,
        status: 'Available',
        maintenanceFrequency: 'Quarterly',
        nextMaintenanceDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now (due soon)
        lastMaintenanceDate: new Date('2023-12-01'),
        createdBy: users[0]._id,
        salvageValue: 100,
        usefulLife: 8
      },
      {
        assetName: 'Epson Projector',
        assetType: 'Non-IT',
        category: 'Projector',
        serialNumber: 'PROJ-2023-001',
        location: 'Conference Room B',
        department: 'General',
        purchaseDate: new Date('2023-04-10'),
        vendor: vendors[2]._id,
        cost: 450,
        status: 'Available',
        maintenanceFrequency: 'Yearly',
        nextMaintenanceDate: new Date('2024-04-10'),
        createdBy: users[0]._id,
        salvageValue: 50,
        usefulLife: 5
      },
      {
        assetName: 'Wireless Mouse',
        assetType: 'Non-IT',
        category: 'Mouse',
        serialNumber: 'MOUSE-2023-001',
        location: 'Office Floor 1',
        department: 'IT',
        purchaseDate: new Date('2023-05-01'),
        vendor: vendors[0]._id,
        cost: 25,
        status: 'Assigned',
        assignedTo: users[1]._id,
        maintenanceFrequency: 'None',
        createdBy: users[0]._id,
        salvageValue: 0,
        usefulLife: 2
      }
    ]);
    console.log('Assets created (IT and Non-IT)');

    // Update software installation counts
    for (const sw of software) {
      const count = assets.filter(a => a.installedSoftware.includes(sw._id)).length;
      sw.installationCount = count;
      sw.installedOn = assets.filter(a => a.installedSoftware.includes(sw._id)).map(a => a._id);
      await sw.save();
    }

    // Create Licenses
    const licenses = await License.create([
      {
        softwareName: 'Microsoft Office 365',
        licenseType: 'Per User',
        licenseKey: 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX',
        totalPurchased: 50,
        assignedLicenses: 35,
        expiryDate: new Date('2025-12-31'),
        renewalDate: new Date('2025-11-01'),
        cost: 5000,
        vendor: vendors[1]._id,
        complianceStatus: 'Compliant'
      },
      {
        softwareName: 'Adobe Creative Cloud',
        licenseType: 'Per User',
        licenseKey: 'AAAAA-BBBBB-CCCCC-DDDDD-EEEEE',
        totalPurchased: 10,
        assignedLicenses: 8,
        expiryDate: new Date('2024-06-30'),
        renewalDate: new Date('2024-05-01'),
        cost: 6000,
        vendor: vendors[3]._id,
        complianceStatus: 'Compliant'
      },
      {
        softwareName: 'Windows 11 Pro',
        licenseType: 'Per Device',
        licenseKey: 'WWWWW-XXXXX-YYYYY-ZZZZZ-11111',
        totalPurchased: 100,
        assignedLicenses: 45,
        expiryDate: new Date('2027-01-01'),
        cost: 15000,
        vendor: vendors[1]._id,
        complianceStatus: 'Underused'
      },
      {
        softwareName: 'Zoom Pro',
        licenseType: 'Subscription',
        licenseKey: 'ZOOM-PRO-2024-XXXXX',
        totalPurchased: 25,
        assignedLicenses: 28,
        expiryDate: new Date('2024-03-15'),
        renewalDate: new Date('2024-02-15'),
        cost: 3750,
        vendor: vendors[1]._id,
        complianceStatus: 'Overused'
      },
      {
        softwareName: 'Norton Antivirus',
        licenseType: 'Per Device',
        licenseKey: 'NORTON-2024-XXXXX-YYYYY',
        totalPurchased: 100,
        assignedLicenses: 85,
        expiryDate: new Date('2024-12-31'),
        renewalDate: new Date('2024-11-01'),
        cost: 5000,
        complianceStatus: 'Compliant'
      }
    ]);
    console.log('Licenses created');

    // Create Tickets
    const tickets = await Ticket.create([
      {
        ticketNumber: 'TKT-00001',
        title: 'Laptop screen flickering',
        description: 'The laptop screen flickers intermittently',
        asset: assets[0]._id,
        priority: 'High',
        status: 'Open',
        createdBy: users[1]._id
      },
      {
        ticketNumber: 'TKT-00002',
        title: 'Printer not responding',
        description: 'HP LaserJet not printing documents',
        asset: assets[3]._id,
        priority: 'Medium',
        status: 'In Progress',
        createdBy: users[0]._id,
        assignedTo: users[1]._id
      },
      {
        ticketNumber: 'TKT-00003',
        title: 'Software installation request',
        description: 'Need Adobe Photoshop installed',
        asset: assets[1]._id,
        priority: 'Low',
        status: 'Open',
        createdBy: users[2]._id
      }
    ]);
    console.log('Tickets created');

    // Create Notifications
    await Notification.create([
      {
        type: 'License Expiry',
        title: 'Adobe Creative Cloud expiring soon',
        message: 'Adobe Creative Cloud license expires in 25 days',
        severity: 'Warning',
        relatedTo: { model: 'License', id: licenses[1]._id }
      },
      {
        type: 'License Overuse',
        title: 'Zoom Pro license overused',
        message: 'Zoom Pro has exceeded purchased licenses',
        severity: 'Critical',
        relatedTo: { model: 'License', id: licenses[3]._id }
      },
      {
        type: 'Warranty Expiry',
        title: 'HP LaserJet warranty expiring',
        message: 'Warranty for HP LaserJet expires in 28 days',
        severity: 'Warning',
        relatedTo: { model: 'Asset', id: assets[3]._id }
      }
    ]);
    console.log('Notifications created');

    // Create Audit Logs
    await AuditLog.create([
      {
        action: 'License Assigned',
        entityType: 'License',
        entityId: licenses[0]._id,
        entityName: 'Microsoft Office 365',
        performedBy: users[0]._id,
        details: 'License assigned to user',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
      },
      {
        action: 'Asset Created',
        entityType: 'Asset',
        entityId: assets[0]._id,
        entityName: 'Dell Latitude 5520',
        performedBy: users[0]._id,
        details: 'New asset added to inventory',
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000) // 5 hours ago
      },
      {
        action: 'Ticket Closed',
        entityType: 'Ticket',
        entityId: tickets[1]._id,
        entityName: 'Printer not responding',
        performedBy: users[1]._id,
        details: 'Ticket resolved and closed',
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000) // 1 hour ago
      },
      {
        action: 'License Expired',
        entityType: 'License',
        entityId: licenses[1]._id,
        entityName: 'Adobe Creative Cloud',
        performedBy: users[0]._id,
        details: 'License has expired',
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000) // 3 hours ago
      },
      {
        action: 'Asset Updated',
        entityType: 'Asset',
        entityId: assets[2]._id,
        entityName: 'Dell OptiPlex 7090',
        performedBy: users[1]._id,
        details: 'Asset information updated',
        timestamp: new Date(Date.now() - 30 * 60 * 1000) // 30 minutes ago
      }
    ]);
    console.log('Audit logs created');

    console.log('\n✅ Database seeded successfully!');
    console.log('\nDemo Users:');
    console.log('- Admin: admin@example.com / admin123');
    console.log('- IT Technician: tech@example.com / tech123');
    console.log('- Viewer: viewer@example.com / viewer123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
