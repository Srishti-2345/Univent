import PDFDocument from "pdfkit";
import crypto from "node:crypto";
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js";


//GET /api/events/:eventId/certificate

const generateCertificate = async (req, res) => {
    const { eventId } = req.params;

    //Validate the eventId format
    if (!mongoose.isValidObjectId(eventId)) {
        return res.status(400).json({ success: false, message: "Invalid event id" });
    }

    try {
        //Find the event
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found" });
        }

        //Find the student's registration for this event

        const registration = await Registration.findOne({
            eventId,
            userId: req.user.id,
            status: "active",
        });

        if (!registration) {
            return res.status(404).json({
                success: false,
                message: "No active registration found for this event",
            });
        }

        //Check eligibility: must be checked in

        if (!registration.checkedInAt) {
            return res.status(403).json({
                success: false,
                message: "Certificate is only available after check-in",
            });
        }

        //Get the student's details for the certificate
        const student = await User.findById(req.user.id);
        if (!student) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        //Generate a unique certificate ID

        const rawId = `${eventId}-${req.user.id}`;
        const certificateId = "CERT-" + crypto
            .createHash("sha256")
            .update(rawId)
            .digest("hex")
            .substring(0, 12)
            .toUpperCase();

        // Build the PDF
        const doc = new PDFDocument({
            size: "A4",
            layout: "landscape",
            margins: { top: 60, bottom: 60, left: 72, right: 72 },
        });

        const filename = `UniVent_Certificate_${certificateId}.pdf`;
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);


        doc.pipe(res);

        // --- Certificate Layout ---

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        const centerX = pageWidth / 2;

        // Border
        doc.rect(30, 30, pageWidth - 60, pageHeight - 60)
            .lineWidth(3)
            .strokeColor("#1a365d")
            .stroke();

        // Inner border
        doc.rect(40, 40, pageWidth - 80, pageHeight - 80)
            .lineWidth(1)
            .strokeColor("#3182ce")
            .stroke();

        // Header: "CERTIFICATE OF PARTICIPATION"
        doc.fontSize(14)
            .fillColor("#3182ce")
            .font("Helvetica")
            .text("UNIVENT", 0, 65, { align: "center" });

        doc.moveDown(0.5);
        doc.fontSize(28)
            .fillColor("#1a365d")
            .font("Helvetica-Bold")
            .text("Certificate of Participation", 0, 95, { align: "center" });

        // Decorative line
        doc.moveTo(centerX - 150, 135)
            .lineTo(centerX + 150, 135)
            .lineWidth(2)
            .strokeColor("#3182ce")
            .stroke();

        // "This is to certify that"
        doc.fontSize(14)
            .fillColor("#4a5568")
            .font("Helvetica")
            .text("This is to certify that", 0, 160, { align: "center" });

        // Student Name (large, bold)
        doc.fontSize(30)
            .fillColor("#1a365d")
            .font("Helvetica-Bold")
            .text(student.name, 0, 190, { align: "center" });

        // Roll number (if available)
        if (student.rollNumber) {
            doc.fontSize(12)
                .fillColor("#718096")
                .font("Helvetica")
                .text(`Roll Number: ${student.rollNumber}`, 0, 230, { align: "center" });
        }

        // "has successfully participated in"
        doc.fontSize(14)
            .fillColor("#4a5568")
            .font("Helvetica")
            .text("has successfully participated in", 0, 255, { align: "center" });

        // Event Title (large, colored)
        doc.fontSize(24)
            .fillColor("#2b6cb0")
            .font("Helvetica-Bold")
            .text(event.title, 72, 285, { align: "center", width: pageWidth - 144 });

        // Event details
        const eventDate = new Date(event.date).toLocaleDateString("en-IN", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });

        doc.fontSize(13)
            .fillColor("#4a5568")
            .font("Helvetica")
            .text(`held on ${eventDate} at ${event.location}`, 0, 330, { align: "center" });

        // Check-in timestamp
        const checkedInDate = new Date(registration.checkedInAt).toLocaleDateString("en-IN", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });

        doc.fontSize(11)
            .fillColor("#718096")
            .font("Helvetica")
            .text(`Attendance verified on: ${checkedInDate}`, 0, 360, { align: "center" });


        doc.fontSize(10)
            .fillColor("#a0aec0")
            .font("Helvetica")
            .text(`Certificate ID: ${certificateId}`, 0, pageHeight - 90, { align: "center" });

        // Finalize the PDF
        doc.end();
    } catch (error) {
        console.error("Certificate generation failed:", error);

        if (!res.headersSent) {
            return res.status(500).json({ success: false, message: "Server error" });
        }
    }
};

export { generateCertificate };
