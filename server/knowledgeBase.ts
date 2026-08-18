import { DocumentRecord, KnowledgeBaseStats, SourceChunk } from '../src/types';
import { calculateRelevanceScore, normalizeText } from './retrieval';

// In-memory persistent collections for documents and indexed chunks
let documents: DocumentRecord[] = [];
let indexedChunks: SourceChunk[] = [];

/**
 * Sample Reference Knowledge Base Seeds (Clearly marked as Demo/Reference Templates)
 * These allow immediate testing of the RAG pipeline. Users can clear these and upload
 * their official college documents at any time.
 */
const SEED_DOCUMENTS: { doc: DocumentRecord; chunks: SourceChunk[] }[] = [
  {
    doc: {
      id: 'doc-seed-handbook-01',
      name: '[Sample Demo] College_Student_Services_Handbook_2025.pdf',
      fileType: 'pdf',
      size: 420000,
      uploadedAt: '2025-08-01T09:00:00.000Z',
      status: 'ready',
      chunkCount: 6,
      details: {
        pageCount: 14,
        topics: ['Scholarships', 'Bonafide Certificates', 'Hostel Rules', 'Library Timings', 'Examinations']
      }
    },
    chunks: [
      {
        id: 'seed_chunk_1',
        documentId: 'doc-seed-handbook-01',
        documentName: '[Sample Demo] College_Student_Services_Handbook_2025.pdf',
        fileType: 'pdf',
        location: 'Page 3 (Scholarships & Financial Aid)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
SCHOLARSHIPS & FINANCIAL ASSISTANCE:
1. Merit-cum-Means Scholarship: Available for undergraduate students with annual family income below ₹3,50,000 and minimum CGPA of 7.5. Application deadline: 15th September every academic year. Provides 50% tuition fee waiver.
2. State & National Scholarship Portal (NSP): Students must complete online registration on the NSP portal and submit the verified physical document pack (Income certificate, Aadhaar, previous semester grade sheet) to Student Support Window No. 4 before 30th September.
3. Special Sports & Cultural Excellence Bursary: Up to ₹25,000 per semester for students representing the university at state or national level events.
Contact: scholarship.cell@college.edu | Office: Room 104, Student Affairs Block.`
      },
      {
        id: 'seed_chunk_2',
        documentId: 'doc-seed-handbook-01',
        documentName: '[Sample Demo] College_Student_Services_Handbook_2025.pdf',
        fileType: 'pdf',
        location: 'Page 5 (Bonafide Certificates & Student ID Cards)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
BONAFIDE CERTIFICATES & STUDENT ID CARDS:
1. How to Apply for Bonafide Certificate:
- Step 1: Submit an online requisition via the College ERP Portal (Student Services -> Certificate Request).
- Step 2: Pay the standard processing fee of ₹50 online or at the Cashier counter.
- Step 3: Collect the physically stamped certificate within 2 working days from Student Support Window 2 (10:00 AM - 3:30 PM). Urgent bonafides for passport or visa applications can be expedited upon providing flight/appointment proof.
2. Lost or Damaged Student ID Card:
- File a loss report form at the Security Main Desk.
- Pay the duplicate ID card replacement fee of ₹200.
- Submit receipt and 1 passport photo at the IT Services Helpdesk (First Floor, Academic Block). The new smart RFID card will be issued within 48 hours.`
      },
      {
        id: 'seed_chunk_3',
        documentId: 'doc-seed-handbook-01',
        documentName: '[Sample Demo] College_Student_Services_Handbook_2025.pdf',
        fileType: 'pdf',
        location: 'Page 7 (Central Library Policies & Timings)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
CENTRAL LIBRARY RULES & TIMINGS:
- Regular Working Hours: Monday to Friday: 8:30 AM to 9:00 PM; Saturdays & Sundays: 9:00 AM to 5:00 PM.
- Exam Period Extended Hours: Open 24/7 during Mid-Semester and End-Semester exam weeks (Reading Rooms 1 & 2).
- Borrowing Quota: Undergraduates may borrow up to 4 books for a period of 14 days. Postgraduates may borrow 6 books for 21 days.
- Overdue Fine: ₹2 per book per day for the first 7 days, thereafter ₹5 per book per day.
- Digital Library Access: IEEE Xplore, ScienceDirect, and ACM Digital Library are accessible via the campus intranet and student VPN.
- Library Help Desk: library.services@college.edu | Phone: +91-11-2850-4421.`
      },
      {
        id: 'seed_chunk_4',
        documentId: 'doc-seed-handbook-01',
        documentName: '[Sample Demo] College_Student_Services_Handbook_2025.pdf',
        fileType: 'pdf',
        location: 'Page 9 (Hostel Regulations & Gate Timings)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
HOSTEL RESIDENCE REGULATIONS:
- Gate Closing Timings: Curfew time for all hostels (Boys & Girls) is 9:30 PM strictly. Late entry between 9:30 PM and 10:30 PM requires prior digital approval from the Chief Warden and entry in the Late Register.
- Night Out / Leave Policy: Submit a digital Night-Out request on the Hostel App at least 6 hours in advance, accompanied by SMS/Email consent from registered parents/guardians.
- Mess Timings: Breakfast: 7:30 AM - 9:30 AM | Lunch: 12:30 PM - 2:30 PM | Evening Snacks: 5:00 PM - 6:00 PM | Dinner: 7:30 PM - 9:30 PM.
- Visitors Policy: Day visitors (parents/guardians only) permitted in Visitor Lounge between 4:00 PM and 7:00 PM on weekdays and 10:00 AM to 6:00 PM on weekends.
- Warden Desk: Chief Warden (Hostels): +91-11-2850-4490 | hostel.office@college.edu.`
      },
      {
        id: 'seed_chunk_5',
        documentId: 'doc-seed-handbook-01',
        documentName: '[Sample Demo] College_Student_Services_Handbook_2025.pdf',
        fileType: 'pdf',
        location: 'Page 11 (Examinations, Attendance & Grading Policy)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
EXAMINATION, ATTENDANCE & GRADING RULES:
- Minimum Attendance Requirement: A minimum of 75% attendance is mandatory in each individual course to appear for the End-Semester Examination. Students with attendance between 65% and 74.9% may apply for medical condonation by submitting registered hospital medical certificates within 7 days of recovery.
- Re-evaluation & Grade Verification: Students may apply for answer script re-evaluation within 10 days of grade declaration by paying ₹300 per subject via the Examination Portal.
- Make-up / Backlog Examinations: Scheduled in the month of July for even semesters and January for odd semesters.
- Controller of Examinations (COE): coe.exams@college.edu | Room 201, Administrative Tower.`
      },
      {
        id: 'seed_chunk_6',
        documentId: 'doc-seed-handbook-01',
        documentName: '[Sample Demo] College_Student_Services_Handbook_2025.pdf',
        fileType: 'pdf',
        location: 'Page 13 (Health Centre, Counseling & Grievances)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
STUDENT WELLNESS, COUNSELING & GRIEVANCE REDRESSAL:
- Campus Health Centre: 24/7 emergency care with resident medical officer and ambulance facility. Free general medicines and OPD consultations for all enrolled students. Emergency Helpline: +91-11-2850-108.
- Student Psychological Counseling Support: Confidential counseling sessions available Monday to Friday (10:00 AM - 5:00 PM) at Student Wellness Centre, 2nd Floor. Book via counsel@college.edu.
- Internal Complaints & Anti-Ragging Cell: Zero tolerance policy. Anti-Ragging Helpline (24/7): 1800-180-5522 | antiragging@college.edu | Presiding Officer: Prof. M. Sharma (Room 302).`
      }
    ]
  },
  {
    doc: {
      id: 'doc-seed-contacts-02',
      name: '[Sample Demo] Department_Contacts_and_Office_Timings.xlsx',
      fileType: 'xlsx',
      size: 185000,
      uploadedAt: '2025-08-01T09:15:00.000Z',
      status: 'ready',
      chunkCount: 3,
      details: {
        sheetNames: ['Administrative_Offices', 'Academic_Departments', 'Student_Services_Helpline'],
        topics: ['Office Timings', 'Department Phone Numbers', 'Emails', 'Building Locations']
      }
    },
    chunks: [
      {
        id: 'seed_chunk_7',
        documentId: 'doc-seed-contacts-02',
        documentName: '[Sample Demo] Department_Contacts_and_Office_Timings.xlsx',
        fileType: 'xlsx',
        location: 'Sheet: Administrative_Offices (Rows 2-8)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes] [Sheet: Administrative_Offices]
• Office: Examination Branch | Head: Controller of Examinations | Location: Admin Tower Room 201 | Timings: 9:30 AM - 5:00 PM (Lunch: 1:00 PM - 2:00 PM) | Email: coe.exams@college.edu | Phone: +91-11-2850-4401
• Office: Student Affairs & Scholarships | Head: Dean Student Welfare | Location: Student Centre Room 104 | Timings: 9:00 AM - 4:30 PM | Email: studentaffairs@college.edu | Phone: +91-11-2850-4402
• Office: Academic Registrar & Bonafide Desk | Head: Deputy Registrar | Location: Ground Floor Main Building | Timings: 10:00 AM - 4:00 PM | Email: registrar.academic@college.edu | Phone: +91-11-2850-4403
• Office: Accounts & Tuition Fee Counter | Head: Chief Accounts Officer | Location: Admin Tower Room 102 | Timings: 9:30 AM - 3:30 PM | Email: accounts.fees@college.edu | Phone: +91-11-2850-4404`
      },
      {
        id: 'seed_chunk_8',
        documentId: 'doc-seed-contacts-02',
        documentName: '[Sample Demo] Department_Contacts_and_Office_Timings.xlsx',
        fileType: 'xlsx',
        location: 'Sheet: Academic_Departments (Rows 2-7)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes] [Sheet: Academic_Departments]
• Dept: Computer Science & Engineering (CSE) | HOD: Dr. Rajesh K. | Location: CS Block 3rd Floor | Timings: 8:30 AM - 5:00 PM | Email: hod.cse@college.edu | Phone: +91-11-2850-4410
• Dept: Information Science & Engineering (ISE) | HOD: Dr. Anita V. | Location: CS Block 2nd Floor | Timings: 8:30 AM - 5:00 PM | Email: hod.ise@college.edu | Phone: +91-11-2850-4411
• Dept: Electronics & Communication (ECE) | HOD: Dr. S. Raman | Location: EC Block 1st Floor | Timings: 8:30 AM - 5:00 PM | Email: hod.ece@college.edu | Phone: +91-11-2850-4412
• Dept: Mechanical Engineering (ME) | HOD: Dr. P. Joshi | Location: Mech Workshop Block | Timings: 8:30 AM - 4:30 PM | Email: hod.mech@college.edu | Phone: +91-11-2850-4413`
      },
      {
        id: 'seed_chunk_9',
        documentId: 'doc-seed-contacts-02',
        documentName: '[Sample Demo] Department_Contacts_and_Office_Timings.xlsx',
        fileType: 'xlsx',
        location: 'Sheet: Student_Services_Helpline (Rows 2-6)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes] [Sheet: Student_Services_Helpline]
• Service: Training & Placement Cell (T&P) | Location: Placement Block Level 2 | Email: placements@college.edu | Phone: +91-11-2850-4450 | Office Hours: 9:00 AM - 6:00 PM
• Service: IT Helpdesk & WiFi Access | Location: Central Computing Lab | Email: ithelpdesk@college.edu | Phone: +91-11-2850-4460 | Hours: 8:30 AM - 7:00 PM
• Service: International Student Support Desk | Location: Student Centre Room 205 | Email: international.desk@college.edu | Phone: +91-11-2850-4470
• Service: Transport & Bus Pass Counter | Location: Security Gate 1 | Email: transport@college.edu | Counter Hours: 10:00 AM - 2:00 PM`
      }
    ]
  },
  {
    doc: {
      id: 'doc-seed-courses-03',
      name: '[Sample Demo] Academic_Procedures_and_Course_Codes.pdf',
      fileType: 'pdf',
      size: 290000,
      uploadedAt: '2025-08-01T09:30:00.000Z',
      status: 'ready',
      chunkCount: 3,
      details: {
        pageCount: 8,
        topics: ['Course Codes', 'BCS501', 'Electives', 'Transcripts', 'Degree Verification']
      }
    },
    chunks: [
      {
        id: 'seed_chunk_10',
        documentId: 'doc-seed-courses-03',
        documentName: '[Sample Demo] Academic_Procedures_and_Course_Codes.pdf',
        fileType: 'pdf',
        location: 'Page 2 (Course Codes & Syllabus Reference: BCS501)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
COURSE CODE DIRECTORY - 5TH SEMESTER COMPUTER SCIENCE:
- Course Code: BCS501 (also recognized as BCS 501 / CS501 / BCS-501)
- Course Title: Computer Networks & Internet Protocols (4 Credits: 3L + 1T + 0P)
- Course Coordinator: Prof. Anand Verma (Office: CS Block Room 314, Email: averma@college.edu)
- Practical Lab Linked: BCSL502 (Computer Networks Lab, Room Lab 304, Wednesdays 2:00 PM - 5:00 PM)
- Continuous Internal Assessment (CIE): Two Internal Tests (25 marks each) + 1 Assignment (10 marks) + 1 Mini-Project (15 marks). Total: 50 marks.
- Semester End Exam (SEE): 3-hour written exam covering 5 modules (50% weightage).`
      },
      {
        id: 'seed_chunk_11',
        documentId: 'doc-seed-courses-03',
        documentName: '[Sample Demo] Academic_Procedures_and_Course_Codes.pdf',
        fileType: 'pdf',
        location: 'Page 4 (Transcripts & Migration Certificates)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
TRANSCRIPTS, DEGREE CERTIFICATES & MIGRATION:
1. Official Transcripts Request:
- Apply online at transcripts.college.edu.
- Fee: ₹500 for the first set (5 copies), ₹100 per additional copy.
- International courier delivery available for WES/foreign universities upon payment of postal charges.
- Processing Timeline: 5 to 7 working days.
2. Migration Certificate / Transfer Certificate:
- Requires No-Dues Clearance form signed by Department HOD, Library, Accounts, and Hostel Warden.
- Submit cleared form at Academic Section Counter 3. Issued within 3 working days.`
      },
      {
        id: 'seed_chunk_12',
        documentId: 'doc-seed-courses-03',
        documentName: '[Sample Demo] Academic_Procedures_and_Course_Codes.pdf',
        fileType: 'pdf',
        location: 'Page 6 (Internships & Attendance Leave Procedure)',
        content: `[SAMPLE DEMO RESOURCE - For Demonstration Purposes]
INTERNSHIP CREDIT APPROVAL & ONDUTY (OD) LEAVE:
- Mandatory 8th Semester Internship / Summer Internship: Requires prior NOC (No Objection Certificate) from Training & Placement Cell.
- On-Duty (OD) Attendance for Hackathons / Technical Conferences: Submit participation invitation letter to Department HOD at least 3 days in advance. Maximum 10 days OD attendance permitted per semester.
- Academic Calendar Key Dates: Semester Commencement: 1st August; Mid-Term Exams: 10th-18th October; End-Semester Lab Exams: 25th Nov - 2nd Dec; Theory Exams: 8th - 23rd December.`
      }
    ]
  }
];

// Initialize with seed documents
export function initializeKnowledgeBase(): void {
  documents = [];
  indexedChunks = [];
  for (const item of SEED_DOCUMENTS) {
    documents.push(item.doc);
    indexedChunks.push(...item.chunks);
  }
}

// Clear all documents for completely clean real uploads
export function clearAllDocuments(): void {
  documents = [];
  indexedChunks = [];
}

// Initial execution
initializeKnowledgeBase();

export function listDocuments(): DocumentRecord[] {
  return [...documents];
}

export function addDocumentWithChunks(doc: DocumentRecord, chunks: SourceChunk[]): void {
  // Remove existing doc if replacement
  documents = documents.filter(d => d.id !== doc.id);
  indexedChunks = indexedChunks.filter(c => c.documentId !== doc.id);

  documents.unshift(doc);
  indexedChunks.push(...chunks);
}

export function deleteDocument(docId: string): boolean {
  const initialLength = documents.length;
  documents = documents.filter(d => d.id !== docId);
  indexedChunks = indexedChunks.filter(c => c.documentId !== docId);
  return documents.length < initialLength;
}

export function resetToSeedDocuments(): void {
  initializeKnowledgeBase();
}

export function getKnowledgeBaseStats(): KnowledgeBaseStats {
  const categoryCounts: Record<string, number> = {};
  for (const doc of documents) {
    const type = doc.fileType.toUpperCase();
    categoryCounts[type] = (categoryCounts[type] || 0) + 1;
  }

  const isApiKeyConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '');

  return {
    totalDocuments: documents.length,
    totalChunks: indexedChunks.length,
    categories: Object.entries(categoryCounts).map(([name, count]) => ({ name, count })),
    isApiKeyConfigured
  };
}

/**
 * Searches knowledge base using normalized hybrid scoring
 * Returns top-K matched chunks with scores and matched query tokens
 */
export function searchKnowledgeBase(
  query: string,
  topK: number = 4
): { results: SourceChunk[]; normalizedQuery: string; maxScore: number } {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery || indexedChunks.length === 0) {
    return { results: [], normalizedQuery, maxScore: 0 };
  }

  const scoredList = indexedChunks.map(chunk => {
    const { score, matchedTerms } = calculateRelevanceScore(query, chunk, indexedChunks.length);
    return {
      chunk: {
        ...chunk,
        score
      },
      score,
      matchedTerms
    };
  });

  // Filter chunks with positive relevance and sort descending
  const matching = scoredList
    .filter(item => item.score > 0.8)
    .sort((a, b) => b.score - a.score);

  const topResults = matching.slice(0, topK).map(item => item.chunk);
  const maxScore = topResults.length > 0 ? (topResults[0].score || 0) : 0;

  return {
    results: topResults,
    normalizedQuery,
    maxScore
  };
}

export function getAllChunksForDoc(docId: string): SourceChunk[] {
  return indexedChunks.filter(c => c.documentId === docId);
}
