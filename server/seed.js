require("node:dns/promises").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const mongoose = require("mongoose");
const Doctor = require("./models/Doctor");

// Sirf testing ke liye dummy data, ye real doctors nahi hain
const doctors = [
  { name: "Dr. Test Anjali Verma", gender: "female", specialization: "Gynecologist", qualification: "MBBS, MD (OBG)", experienceYears: 12, languages: ["Hindi", "English"], mode: ["online", "offline"], city: "Bareilly", clinicAddress: "Sample Clinic, Civil Lines", fee: 500, about: "Periods, PCOS aur pregnancy care.", rating: 4.7, verified: true, nmcRegNo: "DUMMY-001" },
  { name: "Dr. Test Neha Sharma", gender: "female", specialization: "Gynecologist", qualification: "MBBS, DGO", experienceYears: 8, languages: ["Hindi"], mode: ["offline"], city: "Lucknow", clinicAddress: "Sample Clinic, Gomti Nagar", fee: 600, about: "Women's reproductive health.", rating: 4.5, verified: true, nmcRegNo: "DUMMY-002" },
  { name: "Dr. Test Pooja Singh", gender: "female", specialization: "Gynecologist", qualification: "MBBS, MS (OBG)", experienceYears: 15, languages: ["Hindi", "English"], mode: ["online"], city: "Delhi", clinicAddress: "", fee: 800, about: "Menopause aur hormonal issues.", rating: 4.8, verified: true, nmcRegNo: "DUMMY-003" },
  { name: "Dr. Test Ritu Gupta", gender: "female", specialization: "Dermatologist", qualification: "MBBS, MD (Derma)", experienceYears: 9, languages: ["Hindi", "English"], mode: ["online", "offline"], city: "Bareilly", clinicAddress: "Sample Skin Clinic, Station Road", fee: 450, about: "Acne, hair fall aur skin problems.", rating: 4.4, verified: true, nmcRegNo: "DUMMY-004" },
  { name: "Dr. Test Kavita Mishra", gender: "female", specialization: "Psychologist", qualification: "M.Phil (Clinical Psychology)", experienceYears: 7, languages: ["Hindi", "English"], mode: ["online"], city: "Mumbai", clinicAddress: "", fee: 700, about: "Stress, anxiety aur emotional wellbeing.", rating: 4.9, verified: true, nmcRegNo: "DUMMY-005" },
  { name: "Dr. Test Sunita Rao", gender: "female", specialization: "Nutritionist", qualification: "MSc (Dietetics)", experienceYears: 6, languages: ["Hindi", "English"], mode: ["online"], city: "Jaipur", clinicAddress: "", fee: 400, about: "PCOS diet aur weight management.", rating: 4.3, verified: true, nmcRegNo: "DUMMY-006" },
  { name: "Dr. Test Meena Joshi", gender: "female", specialization: "General Physician", qualification: "MBBS", experienceYears: 10, languages: ["Hindi"], mode: ["offline"], city: "Bareilly", clinicAddress: "Sample Health Centre, Pilibhit Road", fee: 300, about: "General health aur anemia.", rating: 4.2, verified: true, nmcRegNo: "DUMMY-007" },
  { name: "Dr. Test Rahul Khanna", gender: "male", specialization: "General Physician", qualification: "MBBS, MD", experienceYears: 14, languages: ["Hindi", "English"], mode: ["online", "offline"], city: "Delhi", clinicAddress: "Sample Clinic, Dwarka", fee: 500, about: "General medicine.", rating: 4.6, verified: true, nmcRegNo: "DUMMY-008" },
  { name: "Dr. Test Farah Khan", gender: "female", specialization: "Gynecologist", qualification: "MBBS, MD (OBG)", experienceYears: 11, languages: ["Hindi", "English", "Urdu"], mode: ["online", "offline"], city: "Lucknow", clinicAddress: "Sample Clinic, Hazratganj", fee: 650, about: "Pregnancy aur fertility care.", rating: 4.6, verified: true, nmcRegNo: "DUMMY-009" },
  { name: "Dr. Test Isha Malhotra", gender: "female", specialization: "Psychologist", qualification: "MA, RCI Licensed", experienceYears: 5, languages: ["English", "Hindi"], mode: ["online"], city: "Pune", clinicAddress: "", fee: 600, about: "Counselling aur mental health.", rating: 4.5, verified: false, nmcRegNo: "DUMMY-010" },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Doctor.deleteMany({});
    await Doctor.insertMany(doctors);
    console.log(`${doctors.length} dummy doctors added`);
  } catch (err) {
    console.error("Seed error:", err.message);
  } finally {
    await mongoose.disconnect();
  }
};

seed();