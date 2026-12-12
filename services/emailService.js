const nodemailer = require('nodemailer');

const sendScoreEmail = async (email, name, score, passed, certificateUrl, nextRevisionDate) => {
    try {
        const revisionStr = nextRevisionDate ? nextRevisionDate.toDateString() : 'soon';

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.log(`[Mock Email] To: ${email}, Name: ${name}, Score: ${score}, Revision: ${revisionStr}`);
            return;
        }

        let transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false, // Use STARTTLS
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        let htmlContent = `
            <div style="font-family: Arial, sans-serif; padding: 20px; border-radius: 10px; background-color: #f9fafb;">
                <h2 style="color: #1d4ed8;">Hello ${name}! 👋</h2>
                <p>Your recent quiz results are in:</p>
                <div style="background: white; padding: 15px; border-radius: 8px; border-left: 5px solid ${passed ? '#22c55e' : '#ef4444'};">
                    <p><strong>Score:</strong> ${score.toFixed(0)}%</p>
                    <p><strong>Status:</strong> ${passed ? 'PASSED ✅' : 'REVISION NEEDED ❌'}</p>
                </div>
                
                <p style="margin-top: 20px;">
                    <strong>Next Revision Scheduled:</strong> ${revisionStr}
                </p>
                <p style="font-size: 0.9em; color: #6b7280;">
                    ${passed
                ? "Great job! A quick review in a week will help lock this into your long-term memory."
                : "No worries! Review the material today and try again tomorrow to master the concepts."}
                </p>
        `;

        if (passed && certificateUrl) {
            htmlContent += `<p style="margin-top: 20px;"><a href="http://localhost:5000${certificateUrl}" style="background: #2563eb; color: white; padding: 10px 20px; border-radius: 5px; text-decoration: none; font-weight: bold;">Download Your Certificate</a></p>`;
        }

        htmlContent += `</div>`;

        let info = await transporter.sendMail({
            from: `"OLMS Study Buddy" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: passed ? `Excellent work on your quiz, ${name}! ✨` : `Ready for a quick review, ${name}? 📚`,
            html: htmlContent
        });

        console.log("Message sent: %s", info.messageId);
    } catch (error) {
        console.error('Error sending email:', error);
    }
};

const sendMeetingReminder = async (to, courseName, time, link) => {
    try {
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.log(`[Mock Reminder] To: ${to}, Course: ${courseName}, Time: ${time}, Link: ${link}`);
            return;
        }

        let transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false, // Use STARTTLS
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const mailOptions = {
            from: `"Focus Layer LMS" <${process.env.EMAIL_USER}>`,
            to: to,
            subject: `New Live Class Scheduled: ${courseName} 📅`,
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <span style="background: #3b82f6; color: white; padding: 8px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">Class Announcement</span>
                    </div>
                    <h2 style="color: #1e293b; text-align: center; margin-bottom: 10px;">New Session Scheduled!</h2>
                    <p style="color: #475569; text-align: center; line-height: 1.6;">Great news! A new live class for your interested topic <strong>${courseName}</strong> has been officially scheduled.</p>
                    
                    <div style="background: #f8fafc; padding: 20px; border-radius: 12px; margin: 25px 0; border: 1px dashed #cbd5e1;">
                        <p style="margin: 0; color: #64748b; font-size: 14px;"><strong>Start Time:</strong> ${time}</p>
                        <p style="margin: 3px 0 0 0; color: #64748b; font-size: 14px;"><strong>Platform:</strong> Video Conferencing</p>
                        <p style="margin: 3px 0 0 0; color: #64748b; font-size: 14px;"><strong>Topic:</strong> ${courseName}</p>
                    </div>

                    <p style="color: #1e293b; text-align: center; margin-bottom: 20px;">You can join directly using the button below at the scheduled time:</p>

                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${link}" style="background-color: #3b82f6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.5);">View Meeting Link</a>
                    </div>
                    
                    <p style="color: #94a3b8; font-size: 11px; text-align: center; margin-top: 40px;">
                        Save this link to your calendar: <br>
                        <a href="${link}" style="color: #3b82f6;">${link}</a>
                    </p>
                    <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 20px 0;">
                    <p style="font-size: 10px; color: #cbd5e1; text-align: center;">Focus Layer LMS - Empowering your learning journey with AI.</p>
                </div>
            `
        };

        let info = await transporter.sendMail(mailOptions);
        console.log(`Reminder email sent: ${info.messageId}`);
    } catch (error) {
        console.error(`Error sending reminder email to ${to}:`, error);
    }
};

const sendCancellationEmail = async (to, courseName, time) => {
    try {
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.log(`[Mock Cancellation] To: ${to}, Course: ${courseName}, Time: ${time}`);
            return;
        }

        let transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false, // Use STARTTLS
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const mailOptions = {
            from: `"Focus Layer LMS" <${process.env.EMAIL_USER}>`,
            to: to,
            subject: `Class Cancellation: ${courseName} ⚠️`,
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #fee2e2; border-radius: 16px; background-color: #ffffff;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <span style="background: #ef4444; color: white; padding: 8px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">Session Cancelled</span>
                    </div>
                    <h2 style="color: #1e293b; text-align: center; margin-bottom: 10px;">Important Update</h2>
                    <p style="color: #475569; text-align: center; line-height: 1.6;">We regret to inform you that the live class for <strong>${courseName}</strong> scheduled for <strong>${time}</strong> has been **cancelled**.</p>
                    
                    <div style="background: #fff1f2; padding: 20px; border-radius: 12px; margin: 25px 0; border: 1px dashed #fecaca;">
                        <p style="margin: 0; color: #991b1b; font-size: 14px; text-align: center;"><strong>No action is required from your side.</strong> We will notify you once a new session is scheduled.</p>
                    </div>

                    <p style="color: #64748b; text-align: center; font-size: 13px;">We apologize for the inconvenience and appreciate your understanding.</p>
                    
                    <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 20px 0;">
                    <p style="font-size: 10px; color: #cbd5e1; text-align: center;">Focus Layer LMS - Academic Support Team</p>
                </div>
            `
        };

        let info = await transporter.sendMail(mailOptions);
        console.log(`[Email] SUCCESS: Cancellation sent to ${to} (${info.messageId})`);
    } catch (error) {
        console.error(`[Email] ERROR sending cancellation email to ${to}:`, error.message);
    }
};

const testConnection = async () => {
    try {
        let transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false, // Use STARTTLS
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
        await transporter.verify();
        return { success: true };
    } catch (error) {
        console.error(`[Email] SMTP Verification FAILED:`, error.message);
        return { success: false, error: error.message };
    }
};

module.exports = { sendScoreEmail, sendMeetingReminder, sendCancellationEmail, testConnection };
