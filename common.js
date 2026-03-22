// Helper: generate random ID
function generateId() {
    return Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

// Generate secure random password (format: a3f9k2)
function generateSecurePassword() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let password = '';
    for (let i = 0; i < 6; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
}

// Generate Patient ID (format: PAT-XXXX)
function generatePatientId(existingPatients = []) {
    let newId;
    let attempts = 0;
    do {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        newId = `PAT-${randomNum}`;
        attempts++;
    } while (existingPatients.some(p => p.patientId === newId) && attempts < 100);
    return newId;
}

// Copy text to clipboard
function copyToClipboard(text, callback) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            if (callback) callback(true);
            showNotification('✅ Copied to clipboard!', 'success');
        }).catch(() => {
            if (callback) callback(false);
            showNotification('Failed to copy', 'danger');
        });
    } else {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            if (callback) callback(true);
            showNotification('✅ Copied to clipboard!', 'success');
        } catch {
            if (callback) callback(false);
            showNotification('Failed to copy', 'danger');
        }
        document.body.removeChild(textarea);
    }
}

// Format phone for Kenya (+254)
function formatKenyanPhone(phone) {
    if (!phone) return '';
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) cleaned = '254' + cleaned.slice(1);
    if (!cleaned.startsWith('254')) cleaned = '254' + cleaned;
    return '+' + cleaned;
}

// Simulate sending SMS/email (for demo)
function sendCommunication(method, recipient, subject, body) {
    if (!recipient) return;
    console.log(`[${method.toUpperCase()}] to ${recipient}: ${subject} - ${body}`);
    // In a real app, you would integrate with an SMS/email API.
    // For demo, we show an in-app notification.
    showNotification(`📧 ${method === 'sms' ? 'SMS' : 'Email'} would be sent to ${recipient}`, 'info');
}

// Show in-app toast notification
function showNotification(message, type = 'info') {
    const notif = document.createElement('div');
    notif.className = `alert alert-${type}`;
    notif.textContent = message;
    notif.style.position = 'fixed';
    notif.style.bottom = '20px';
    notif.style.right = '20px';
    notif.style.zIndex = '9999';
    notif.style.maxWidth = '300px';
    notif.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 5000);
}

// Data helpers
function getPatients() {
    return JSON.parse(localStorage.getItem('patients')) || [];
}
function savePatients(patients) {
    localStorage.setItem('patients', JSON.stringify(patients));
}
function getDoctors() {
    return JSON.parse(localStorage.getItem('doctors')) || [];
}
function saveDoctors(doctors) {
    localStorage.setItem('doctors', JSON.stringify(doctors));
}
function getMedications() {
    return JSON.parse(localStorage.getItem('medications')) || [];
}
function getAppointments() {
    return JSON.parse(localStorage.getItem('appointments')) || [];
}
function getDiagnoses() {
    return JSON.parse(localStorage.getItem('diagnoses')) || [];
}
function getProgressNotes() {
    return JSON.parse(localStorage.getItem('progressNotes')) || [];
}
function getMessages() {
    return JSON.parse(localStorage.getItem('messages')) || [];
}
function getEmergencies() {
    return JSON.parse(localStorage.getItem('emergencies')) || [];
}

// Reminder checker (medications & appointments)
function startReminderChecker() {
    setInterval(() => {
        const now = new Date();
        const medications = getMedications();
        const appointments = getAppointments();
        const patients = getPatients();

        // Medication reminders
        medications.forEach(med => {
            if (med.reminderSent) return;
            const patient = patients.find(p => p.patientId === med.patientId);
            if (!patient) return;
            const medDateTime = new Date(med.startDate);
            const [hour, minute] = med.time.split(':');
            medDateTime.setHours(parseInt(hour), parseInt(minute), 0);
            const diff = Math.abs(medDateTime - now);
            if (medDateTime.toDateString() === now.toDateString() && diff < 15 * 60 * 1000) {
                // Send reminder
                showNotification(`💊 Reminder: Take ${med.drug} (${med.dosage})`, 'success');
                sendCommunication('sms', patient.phone, 'Medication Reminder',
                    `Dear ${patient.name}, it's time to take your ${med.drug} (${med.dosage}).`);
                med.reminderSent = true;
                localStorage.setItem('medications', JSON.stringify(medications));
            }
        });

        // Appointment reminders (1 day before)
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().slice(0,10);
        appointments.forEach(app => {
            if (app.reminderSent) return;
            if (app.date === tomorrowStr) {
                const patient = patients.find(p => p.patientId === app.patientId);
                if (patient) {
                    sendCommunication('sms', patient.phone, 'Appointment Reminder',
                        `Hello ${patient.name}, you have an appointment with Dr. ${app.doctor} tomorrow at ${app.time}.`);
                    sendCommunication('email', patient.email, 'Appointment Reminder',
                        `Your appointment with Dr. ${app.doctor} is scheduled for ${app.date} at ${app.time}. Reason: ${app.reason}`);
                    app.reminderSent = true;
                    localStorage.setItem('appointments', JSON.stringify(appointments));
                }
            }
        });
    }, 60000);
}

// Start checker on page load
startReminderChecker();