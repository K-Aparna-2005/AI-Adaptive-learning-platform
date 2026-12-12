const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const User = require('../models/User');

const generateCertificate = async (user, courseId) => {
    const course = await Course.findById(courseId);
    const pdfName = `cert-${user._id}-${courseId}-${Date.now()}.pdf`;
    const certDir = path.join(__dirname, '../public/certificates');
    if (!fs.existsSync(certDir)) {
        fs.mkdirSync(certDir, { recursive: true });
    }
    const pdfPath = path.join(certDir, pdfName);

    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            layout: 'landscape',
            size: 'A4',
        });

        const writeStream = fs.createWriteStream(pdfPath);
        doc.pipe(writeStream);

        // Colors and dimensions
        const pw = doc.page.width;
        const ph = doc.page.height;
        const primaryColor = '#264E58'; // Dark Teal
        const accentColor = '#4E7E8B'; // Lighter Teal
        const textColor = '#333333';

        // 1. Background and Borders
        doc.rect(0, 0, pw, ph).fill('#ffffff');
        
        // Double frame
        doc.rect(20, 20, pw - 40, ph - 40).lineWidth(3).stroke(primaryColor);
        doc.rect(26, 26, pw - 52, ph - 52).lineWidth(1).stroke(primaryColor);

        // 2. Corner Geometric Shapes
        // Top-Left corner
        doc.polygon([0, 0], [180, 0], [0, 180]).fill(primaryColor);
        doc.polygon([0, 200], [50, 150], [0, 150]).fill(accentColor);
        doc.polygon([0, 220], [30, 190], [0, 190]).fill(primaryColor);

        // Bottom-Right corner
        doc.polygon([pw, ph], [pw - 180, ph], [pw, ph - 180]).fill(primaryColor);
        doc.polygon([pw, ph - 200], [pw - 50, ph - 150], [pw, ph - 150]).fill(accentColor);
        doc.polygon([pw, ph - 220], [pw - 30, ph - 190], [pw, ph - 190]).fill(primaryColor);

        // 3. Badges
        // Top-Right Badge (Simulated circle)
        doc.circle(pw - 80, 80, 60).fillAndStroke('#14B8A6', '#0D9488');
        doc.fillColor('white').font('Helvetica-Bold').fontSize(10).text('CERTIFIED', pw - 130, 65, { width: 100, align: 'center' });
        doc.font('Helvetica').fontSize(12).text('Focus Layer', pw - 130, 80, { width: 100, align: 'center' });
        doc.font('Helvetica').fontSize(8).text('Associate', pw - 130, 95, { width: 100, align: 'center' });

        // Top-Left Badge (Simulated ISO/Quality)
        doc.circle(100, 100, 45).lineWidth(2).stroke(primaryColor);
        doc.circle(100, 100, 35).fill(primaryColor);
        doc.fillColor('white').font('Helvetica-Bold').fontSize(14).text('TOP', 70, 85, { width: 60, align: 'center' });
        doc.fontSize(10).text('QUALITY', 70, 105, { width: 60, align: 'center' });

        // 4. Center Typography
        // Main Title
        doc.fillColor(textColor).font('Times-Roman').fontSize(45)
           .text('CERTIFICATE', 0, 70, { align: 'center', characterSpacing: 5 });
           
        doc.font('Times-Roman').fontSize(15)
           .text('O F   C O M P L E T I O N', 0, 120, { align: 'center', characterSpacing: 6 });
        
        // Horizontal line under title
        doc.moveTo(pw/2 - 150, 150).lineTo(pw/2 + 150, 150).lineWidth(1).stroke(textColor);

        doc.moveDown(2);
        doc.font('Helvetica').fontSize(13)
           .text('Focus Layer LMS certifies that', { align: 'center' });
        
        // User Name in Cursive-like style (using Times-Italic for elegance)
        doc.moveDown(1);
        doc.font('Times-Italic').fillColor('#1a1a1a').fontSize(42)
           .text(user.name, { align: 'center' });
        
        doc.moveDown(1);
        doc.font('Helvetica').fillColor('#555555').fontSize(12)
           .text('Has successfully passed the requirements for', { align: 'center' });

        // Line below requirements
        const lineY = doc.y + 10;
        doc.moveTo(pw/2 - 200, lineY).lineTo(pw/2 + 200, lineY).lineWidth(1).stroke('#888888');

        // Course Name
        doc.moveDown(3);
        doc.font('Helvetica-Bold').fillColor('#111111').fontSize(26)
           .text(`${course.title} Professional Certification`, { align: 'center' });
        
        doc.moveDown(0.5);
        doc.font('Helvetica').fillColor('#444444').fontSize(14)
           .text('offered by Focus Layer Solutions', { align: 'center' });

        // 5. Signatures and Meta Details
        // Left Signature
        doc.font('Times-Italic').fillColor('#111111').fontSize(26).text('Admin Signature', 90, ph - 130);
        doc.moveTo(80, ph - 95).lineTo(280, ph - 95).lineWidth(1).stroke(textColor);
        doc.font('Helvetica').fontSize(10).text('Founder & CEO', 80, ph - 85, { width: 200, align: 'center' });

        // Center Logo Graphic
        doc.font('Helvetica-Bold').fillColor('#2563EB').fontSize(22).text('FOCUS', pw/2 - 50, ph - 110);
        doc.fillColor('#10B981').text('LAYER', pw/2 + 30, ph - 110);

        // Right Side Date & ID
        doc.fillColor(textColor).font('Helvetica').fontSize(11);
        
        doc.text(`Certification Date:`, pw - 270, ph - 110);
        doc.font('Helvetica-Bold').text(`${new Date().toLocaleDateString()}`, pw - 150, ph - 110);
        
        doc.font('Helvetica').text(`Certification ID:`, pw - 270, ph - 85);
        doc.font('Helvetica-Bold').text(`FL-${courseId.toString().substring(0,8).toUpperCase()}`, pw - 150, ph - 85);

        doc.end();

        writeStream.on('finish', async () => {
            const pdfUrl = `/certificates/${pdfName}`;

            // Save to database
            const certificate = await Certificate.create({
                studentId: user._id,
                courseId: course._id,
                pdfUrl
            });

            // Update user references
            await User.findByIdAndUpdate(user._id, { $push: { certificates: certificate._id } });

            resolve(pdfUrl);
        });

        writeStream.on('error', (err) => {
            console.error(err);
            reject(err);
        });
    });
};

module.exports = { generateCertificate };
