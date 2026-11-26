// Notification Service: Handles Email, SMS simulation, OTP generation, and Invoices

// In-memory log of recent notifications for testing/evaluation visibility
export const recentNotifications = [];

export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const timestamp = new Date().toISOString();
  console.log(`\n================== [EMAIL DISPATCHED] ==================`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Time: ${timestamp}`);
  console.log(`Content:\n${text || html}`);
  console.log(`========================================================\n`);

  const notification = {
    id: Date.now().toString(),
    type: "email",
    to,
    subject,
    content: text || html,
    timestamp,
  };
  recentNotifications.unshift(notification);
  if (recentNotifications.length > 50) recentNotifications.pop();

  return { success: true, messageId: `msg_${Date.now()}` };
};

export const sendSMS = async ({ to, message }) => {
  const timestamp = new Date().toISOString();
  console.log(`\n=================== [SMS DISPATCHED] ===================`);
  console.log(`To: ${to}`);
  console.log(`Message: ${message}`);
  console.log(`Time: ${timestamp}`);
  console.log(`========================================================\n`);

  const notification = {
    id: Date.now().toString(),
    type: "sms",
    to,
    subject: "SMS Verification",
    content: message,
    timestamp,
  };
  recentNotifications.unshift(notification);
  if (recentNotifications.length > 50) recentNotifications.pop();

  return { success: true };
};

export const generateInvoiceHtml = ({
  invoiceNumber,
  userName,
  userEmail,
  planName,
  amount,
  startDate,
  endDate,
  nextRenewalDate,
  paymentId,
}) => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #0095f6; margin-top: 0;">Instagram Clone - Payment Invoice</h2>
      <p>Dear <strong>${userName}</strong>,</p>
      <p>Thank you for subscribing! Your payment has been successfully processed.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr style="background: #f8f9fa;">
          <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Invoice Number</th>
          <td style="padding: 10px; border-bottom: 1px solid #ddd;">${invoiceNumber}</td>
        </tr>
        <tr>
          <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Plan</th>
          <td style="padding: 10px; border-bottom: 1px solid #ddd;"><strong>${planName.toUpperCase()} PLAN</strong></td>
        </tr>
        <tr style="background: #f8f9fa;">
          <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Amount Paid</th>
          <td style="padding: 10px; border-bottom: 1px solid #ddd;">₹${amount}</td>
        </tr>
        <tr>
          <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Payment Transaction ID</th>
          <td style="padding: 10px; border-bottom: 1px solid #ddd;"><code>${paymentId}</code></td>
        </tr>
        <tr style="background: #f8f9fa;">
          <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Plan Validity</th>
          <td style="padding: 10px; border-bottom: 1px solid #ddd;">${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}</td>
        </tr>
        <tr>
          <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Next Renewal Date</th>
          <td style="padding: 10px; border-bottom: 1px solid #ddd;"><strong>${new Date(nextRenewalDate).toLocaleDateString()}</strong></td>
        </tr>
      </table>
      
      <p style="color: #666; font-size: 13px;">This is a computer-generated invoice. For any inquiries regarding your subscription, please contact support.</p>
    </div>
  `;
};
