
import mongoose from "mongoose";
import { randomUUID } from "crypto";
import Event from "../models/Event.js";
import { minioClient, bucketName } from "../config/objectStorage.js";

// Map verified image formats to safe file extensions.
const imageExtensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Upload or replace an event poster.
export const uploadEventCover = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.eventId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid event id",
    });
  }

  try {
    const event = await Event.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Club admins can only manage events belonging to their own club.
    if (
      req.user.role !== "super_admin" &&
      String(event.clubId) !== req.user.clubId
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this event",
      });
    }

    const extension = imageExtensions[req.file.mimetype];

    if (!extension) {
      return res.status(400).json({
        success: false,
        message: "Unsupported image format",
      });
    }

    // Generate a unique object key instead of trusting the uploaded filename.
    const objectKey = `event-covers/${event._id}/${randomUUID()}.${extension}`;

    // Store the actual image in Silo.
    await minioClient.putObject(
      bucketName,
      objectKey,
      req.file.buffer,
      req.file.size,
      {
        "Content-Type": req.file.mimetype,
      }
    );

    const previousObjectKey = event.coverAsset?.objectKey;

    // Store only the image metadata in MongoDB.
    event.coverAsset = {
      objectKey,
      contentType: req.file.mimetype,
      size: req.file.size,
      originalName: req.file.originalname,
    };

    try {
      await event.save();
    } catch (error) {
      // Remove the newly uploaded file if saving its metadata fails.
      await minioClient.removeObject(bucketName, objectKey);
      throw error;
    }

    // Remove the previous poster after the replacement is saved.
    if (previousObjectKey) {
      try {
        await minioClient.removeObject(bucketName, previousObjectKey);
      } catch (error) {
        console.error("Previous poster cleanup failed:", error.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Event poster uploaded successfully",
      data: {
        coverUrl: `/api/events/${event._id}/cover`,
        coverAsset: event.coverAsset,
      },
    });
  } catch (error) {
    console.error("Event poster upload failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not upload event poster",
    });
  }
};

// Retrieve published posters publicly and draft posters for authorized admins.
export const getEventCover = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.eventId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid event id",
    });
  }

  try {
    const event = await Event.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event or poster not found",
      });
    }

    // Draft posters must not be accessible to students or public visitors.
    if (event.visibility !== "published") {
      const isSuperAdmin = req.user?.role === "super_admin";

      const isOwnClubAdmin =
        req.user?.role === "club_admin" &&
        String(event.clubId) === req.user.clubId;

      if (!isSuperAdmin && !isOwnClubAdmin) {
        return res.status(404).json({
          success: false,
          message: "Event or poster not found",
        });
      }
    }

    if (!event.coverAsset?.objectKey) {
      return res.status(404).json({
        success: false,
        message: "Event poster not found",
      });
    }

    const imageStream = await minioClient.getObject(
      bucketName,
      event.coverAsset.objectKey
    );

    res.set({
      "Content-Type": event.coverAsset.contentType,
      "Content-Length": event.coverAsset.size,
      "Cache-Control":
        event.visibility === "published"
          ? "public, max-age=3600"
          : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    imageStream.on("error", (error) => {
      console.error("Event poster retrieval failed:", error.message);

      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.destroy(error);
      }
    });

    imageStream.pipe(res);
  } catch (error) {
    console.error("Event poster retrieval failed:", error.message);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Could not retrieve event poster",
      });
    }
  }
};
