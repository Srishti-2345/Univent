import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";
import Club from "./models/Club.js";
import Event from "./models/Event.js";

dotenv.config();

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const email=(process.env.SUPER_ADMIN_EMAIL||"admin@univent.edu").toLowerCase().trim();
    const password=process.env.SUPER_ADMIN_PASSWORD||"Password123!";
    let admin=await User.findOne({email});
    if (!admin) {
      admin=await User.create({name:"Super Admin",email,password:await bcrypt.hash(password,10),role:"super_admin",isActive:true});
      console.log("Super admin created:",email);
    } else if (process.env.SUPER_ADMIN_PASSWORD) {
      admin.password=await bcrypt.hash(password,10); admin.role="super_admin"; admin.isActive=true; await admin.save();
    }

    const clubSeeds=[
      {name:"Design Society",slug:"design-society",category:"Arts & culture",description:"A creative community for curious minds."},
      {name:"Tech Collective",slug:"tech-collective",category:"Technology",description:"Building ideas into things that matter."},
      {name:"Campus Music Lab",slug:"campus-music-lab",category:"Music",description:"Good sound, good people, no experience needed."},
      {name:"Outdoor Club",slug:"outdoor-club",category:"Wellness",description:"A little fresh air goes a long way."}
    ];
    const clubs={};
    for (const seed of clubSeeds) clubs[seed.slug]=await Club.findOneAndUpdate({slug:seed.slug},{$set:{...seed,status:"active",createdBy:admin._id}}, {upsert:true,new:true,runValidators:true});

    const eventSeeds=[
      ["The After Hours Market","An evening of local makers, student-run pop-ups, live music, and the kind of food you think about all week.","2026-11-06T18:00:00.000Z","The Quad",240,"design-society"],
      ["Build Something Weekend","48 hours, a team of makers, and a blank canvas. Bring an idea or just bring yourself.","2026-11-12T09:00:00.000Z","Innovation Hall",120,"tech-collective"],
      ["A Softer Kind of Sunday","An unplugged afternoon with student artists, warm light, and nowhere else you need to be.","2026-11-15T16:30:00.000Z","The Greenhouse",90,"campus-music-lab"],
      ["Outside, Together","A beginner-friendly trail walk with a picnic at the lookout. Transport and snacks are on us.","2026-11-21T08:30:00.000Z","North Trailhead",36,"outdoor-club"],
      ["Make Room: Creative Lab","A low-pressure workshop for trying a new medium, meeting a collaborator, and getting your hands messy.","2026-11-25T14:00:00.000Z","Studio 04",60,"design-society"],
      ["Open Mic, Open Mind","Poetry, half-finished songs, and stories worth sharing. Sign-ups are first come, first served.","2026-12-02T19:00:00.000Z","Café Common",75,"campus-music-lab"]
    ];
    for (const [title,description,date,location,capacity,clubSlug] of eventSeeds) {
      await Event.findOneAndUpdate({title},{$set:{title,description,date:new Date(date),location,capacity,clubId:clubs[clubSlug]._id,status:"upcoming",visibility:"published",createdBy:admin._id}}, {upsert:true,new:true,setDefaultsOnInsert:true,runValidators:true});
    }
    console.log("Database seeded for mock-event MVP: clubs and six published events.");
    console.log("Seeded super admin:",email);
    process.exit(0);
  } catch(error) { console.error("Seeding failed:",error.message); process.exit(1); }
};
seedDatabase();