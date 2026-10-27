import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { sampleAnswer } from "./sampleAnswers.js";

dotenv.config();

// Adds the portal's example school data (the sample people, classes, work,
// posts and messages the frontend used to show) as real database records.
// Every example person gets an account: username firstname.lastname,
// password from SEED_EXAMPLE_PASSWORD (Srtvhs@2026 outside production). Nothing
// existing is changed or removed, except that the
// student123 demo login is also enrolled in the STEM 11-A classes, and the
// teacher123 demo logins co-teach the teacher portal's example classes
// (their empty profile fields are filled in).
//
// Two steps, each saved completely or not at all, and each added only once:
//   1. School examples: people, subjects, classes, class work, posts, chats.
//   2. Teacher examples: the eight sections the teacher portal used to show
//      (Adrian Cruz's teaching load) for Adrian and the teacher123 demo
//      logins, plus class announcements, notifications and chats for the
//      example teachers.
// Run again and finished steps are skipped.
//
// Run with: npm run seed:examples (after npm run migrate)

// Password for the new example accounts: SEED_EXAMPLE_PASSWORD in .env. The
// default "Srtvhs@2026" is only allowed outside production.
const password = process.env.SEED_EXAMPLE_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "Srtvhs@2026");
if (!password) {
    console.error("Set SEED_EXAMPLE_PASSWORD in .env before adding example accounts in production.");
    process.exit(1);
}
const domain = "srtvhs.edu.ph";
const day = 24 * 60 * 60 * 1000;
const now = Date.now();
const at = (days, hours = 0, minutes = 0) => new Date(now + days * day + (hours * 60 + minutes) * 60_000);

const usernameOf = (first, last) => `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "");

// ----- People -------------------------------------------------------------

const teachers = [
    { first: "Adrian", last: "Cruz", advisory: "STEM 11-A Adviser", assignment: "Oral Communication", bio: "SHS faculty member focused on confident communication and learner-centered instruction.", officeHours: "Mon–Fri, 3:30–4:30 PM" },
    { first: "Maria", last: "Reyes", advisory: "STEM 11-B Adviser", assignment: "General Mathematics" },
    { first: "Daniel", last: "Santos", advisory: "STEM 11-C Adviser", assignment: "Earth and Life Science" },
    { first: "Carlo", last: "Mendoza", advisory: "", assignment: "Personal Development" },
    { first: "Angela", last: "Flores", advisory: "", assignment: "Pre-Calculus" },
    { first: "Paolo", last: "Garcia", advisory: "", assignment: "General Biology 1" },
    { first: "Liza", last: "Mendoza", advisory: "STEM 12-B Adviser", assignment: "Personal Development", status: "inactive" },
    { first: "Liza", last: "Ramos", advisory: "", assignment: "Empowerment Technologies" },
    { first: "Noel", last: "Castillo", advisory: "", assignment: "21st Century Literature" },
    { first: "Sofia", last: "Navarro", advisory: "", assignment: "Understanding Culture, Society, and Politics" },
    { first: "Marco", last: "Villanueva", advisory: "", assignment: "Physical Education and Health" },
];

const sections = {
    "STEM 11-A": [
        ["Juan", "Dela Cruz"], ["Andrea", "Santos"], ["Miguel", "Reyes"], ["Juan", "Cruz"], ["Mika", "Torres"],
        ["Luis", "Navarro"], ["Sofia", "Castillo"], ["Daniel", "Bautista"], ["Rina", "Mercado"], ["Gabriel", "Aquino"],
        ["Faith", "Ramirez"], ["Liza", "Navarro"], ["Trisha", "Mendoza"],
    ],
    "STEM 11-B": [
        ["Bea", "Villanueva"], ["Noel", "Santos"], ["Adrian", "Velasco"], ["Camille", "Reyes"], ["Nathan", "Cruz"],
        ["Jasmine", "Garcia"], ["Patrick", "Flores"], ["Elaine", "Ramos"], ["Vincent", "Torres"],
    ],
    "STEM 11-C": [["Hannah", "Lim"], ["Kevin", "Dizon"], ["Alyssa", "Fernandez"], ["Jerome", "Pascual"], ["Clarisse", "Tan"]],
    "STEM 12-A": [["Joshua", "Cruz"]],
    "STEM 12-B": [["Nicole", "Ramos"]],
};
const inactiveStudents = new Set(["bea.villanueva"]);

// ----- Subjects and classes ----------------------------------------------

const subjects = [
    ["ORALCOM", "Oral Communication", "Grade 11 STEM"],
    ["GENMATH", "General Mathematics", "Grade 11 STEM"],
    ["ELS", "Earth and Life Science", "Grade 11 STEM"],
    ["PERDEV", "Personal Development", "Grade 11 STEM"],
    ["PRECAL", "Pre-Calculus", "Grade 11 STEM"],
    ["GENBIO1", "General Biology 1", "Grade 11 STEM"],
    ["EMTECH", "Empowerment Technologies", "Grade 11 STEM"],
    ["21CLIT", "21st Century Literature", "Grade 11 STEM"],
    ["UCSP", "Understanding Culture, Society, and Politics", "Grade 11 STEM"],
    ["PEH", "Physical Education and Health", "Grade 11 STEM"],
];

// [subject, section, teacher username, schedule, status]
const classes = [
    ["ORALCOM", "STEM 11-A", "adrian.cruz", "Mon & Wed • 9:30 AM"],
    ["ORALCOM", "STEM 11-B", "adrian.cruz", "Tue & Thu • 10:00 AM"],
    ["ORALCOM", "STEM 11-C", "adrian.cruz", "Wed & Fri • 1:00 PM"],
    ["GENMATH", "STEM 11-A", "maria.reyes", "Tue & Thu • 11:00 AM"],
    ["GENMATH", "STEM 11-B", "maria.reyes", "Mon & Wed • 11:00 AM"],
    ["ELS", "STEM 11-A", "daniel.santos", "Wed & Fri • 2:00 PM"],
    ["ELS", "STEM 11-C", "daniel.santos", "Tue & Thu • 1:00 PM"],
    ["PERDEV", "STEM 11-A", "carlo.mendoza", "Mon & Fri • 2:00 PM"],
    ["PERDEV", "STEM 12-B", "liza.mendoza", "Friday • 2:30 PM", "inactive"],
    ["PRECAL", "STEM 11-A", "angela.flores", "Tue & Fri • 8:00 AM"],
    ["GENBIO1", "STEM 11-A", "paolo.garcia", "Mon & Thu • 1:00 PM"],
    // Completed first-semester subjects
    ["EMTECH", "STEM 11-A", "liza.ramos", "First semester", "inactive"],
    ["21CLIT", "STEM 11-A", "noel.castillo", "First semester", "inactive"],
    ["UCSP", "STEM 11-A", "sofia.navarro", "First semester", "inactive"],
    ["PEH", "STEM 11-A", "marco.villanueva", "First semester", "inactive"],
];

// ----- Class work ---------------------------------------------------------

// [title, due in days, points, competency, Juan's score when already graded]
const assignmentPlans = {
    ORALCOM: [["Speech Outline", -7, 50, "Principles of Speech Writing", 45], ["Audience Analysis Worksheet", 3, 100, "Communicative Strategies"], ["Prepared Speech Performance", 10, 75, "Effective Speech Delivery"]],
    GENMATH: [["Functions Problem Set", -7, 50, "Functions and Their Graphs", 44], ["Graphing Worksheet", 3, 100, "Rational Functions"], ["Business Math Performance Task", 10, 75, "Exponential Functions"]],
    ELS: [["Earth Systems Activity", -7, 40, "Earth's Subsystems", 36], ["Mineral Identification Report", 3, 100, "Minerals and Rocks"], ["Ecosystem Investigation", 10, 80, "Ecosystem Interactions"]],
    PERDEV: [["Personal Timeline", -7, 50, "Knowing Oneself", 47], ["Self-Concept Reflection", 3, 60, "Adolescent Development"], ["Career Development Plan", 10, 100, "Career Development"]],
    PRECAL: [["Conic Sections Worksheet", -7, 50, "Conic Sections", 45], ["Circle Equations Practice", -7, 75, "Circles", 68], ["Parabola Problem Set", 3, 100, "Parabolas"], ["Ellipse and Hyperbola Quiz", 3, 100, "Ellipses and Hyperbolas"], ["Analytic Geometry Task", 10, 75, "Analytic Geometry"]],
    GENBIO1: [["Cell Structure Lab Report", -7, 50, "Cell Structure", 46], ["Microscopy Activity", 3, 100, "Microscopy"], ["Cell Transport Investigation", 10, 75, "Cell Transport"]],
};

const moduleTopics = {
    ORALCOM: [["Communication Foundations", "Models, elements, and purposes of communication"], ["Speech Context and Styles", "Applying appropriate language in different situations"], ["Effective Speech Delivery", "Organization, confidence, voice, and audience awareness"]],
    GENMATH: [["Functions and Their Graphs", "Representing and evaluating real-life functions"], ["Rational Functions", "Equations, inequalities, domains, and ranges"], ["Financial Mathematics", "Interest, annuities, and practical applications"]],
    ELS: [["Earth Systems", "Interactions among the geosphere, atmosphere, and hydrosphere"], ["Earth Materials", "Minerals, rocks, and internal processes"], ["Life Processes", "Cells, organisms, ecosystems, and biodiversity"]],
    PERDEV: [["Knowing Oneself", "Self-awareness, strengths, and areas for growth"], ["Adolescent Development", "Developmental tasks and responsible decision-making"], ["Career and Well-being", "Goals, relationships, stress, and future planning"]],
    PRECAL: [["Course Foundations", "Introduction to analytic geometry"], ["Conic Sections", "Circles, parabolas, ellipses, and hyperbolas"], ["Application and Review", "Performance tasks and assessment preparation"]],
    GENBIO1: [["Course Foundations", "Introduction to the cell"], ["Cell Structure and Function", "Organelles and their roles"], ["Application and Review", "Laboratory tasks and assessment preparation"]],
};

const feedbackLines = ["Well organized and clearly explained.", "Good work. Review the rubric for the last item.", "Complete and accurate.", "Nice effort. Add more supporting details next time."];

// The sections the teacher portal used to show for its one example teacher
// (Adrian Cruz, logged in as teacher123@srtvhs.edu.ph).
const teachingLoad = [
    ["ORALCOM", "STEM 11-A"], ["ORALCOM", "STEM 11-B"], ["ORALCOM", "STEM 11-C"],
    ["GENMATH", "STEM 11-A"], ["GENMATH", "STEM 11-B"],
    ["ELS", "STEM 11-A"], ["ELS", "STEM 11-C"],
    ["PERDEV", "STEM 11-A"],
];

// Step 1: people, subjects, classes, class work, posts and messages.
async function addSchoolExamples(db) {
    try {
        const [[admin]] = await db.query("SELECT user_id FROM users WHERE role = 'admin' AND status = 'active' ORDER BY user_id LIMIT 1");
        const [[demoStudent]] = await db.query("SELECT user_id FROM users WHERE username = 'student123'");
        const adminId = admin?.user_id ?? null;
        const hash = await bcrypt.hash(password, 10);

        await db.beginTransaction();

        const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;
        const ids = {};

        // Accounts and profiles
        const addUser = async ({ first, last, role, status = "active", profile }) => {
            const username = usernameOf(first, last);
            const id = await insert(
                "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [first, last, `${username}@${domain}`, username, hash, role, status]
            );
            await db.query(
                `INSERT INTO user_profiles (user_id, class_name, assignment, contact_number, address, guardian_name, guardian_contact, office_hours, bio, password_updated_at, last_login_at, last_seen_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
                [id, profile.className || null, profile.assignment || null, profile.contact || null, profile.address || null,
                    profile.guardian || null, profile.guardianContact || null, profile.officeHours || null, profile.bio || null,
                    profile.lastLogin ?? null, profile.lastSeen ?? null]
            );
            ids[username] = id;
            return id;
        };

        for (const teacher of teachers) {
            await addUser({
                first: teacher.first, last: teacher.last, role: "teacher", status: teacher.status,
                profile: { className: teacher.advisory, assignment: teacher.assignment, officeHours: teacher.officeHours, bio: teacher.bio, lastLogin: at(-1), lastSeen: teacher.last === "Cruz" ? at(0, 0, -2) : at(-1) }
            });
        }

        let studentNumber = 0;
        const studentsBySection = {};
        for (const [section, people] of Object.entries(sections)) {
            studentsBySection[section] = [];
            for (const [first, last] of people) {
                studentNumber += 1;
                const username = usernameOf(first, last);
                const isJuan = username === "juan.delacruz";
                const id = await addUser({
                    first, last, role: "student", status: inactiveStudents.has(username) ? "inactive" : "active",
                    profile: {
                        className: section,
                        assignment: section.startsWith("STEM 12") ? "Grade 12 STEM" : "6 enrolled subjects",
                        contact: isJuan ? "+63 917 123 4567" : `+63 917 000 ${String(1000 + studentNumber).slice(1)}`,
                        address: isJuan ? "Caloocan City, Metro Manila" : "Caloocan City",
                        guardian: `${["Maria", "Jose", "Ana", "Pedro", "Rosa"][studentNumber % 5]} ${last}`,
                        guardianContact: `+63 918 000 ${String(1000 + studentNumber).slice(1)}`,
                        lastLogin: at(-(studentNumber % 4)),
                        lastSeen: ["andrea.santos", "miguel.reyes"].includes(username) ? at(0, 0, username === "andrea.santos" ? -1 : -12) : at(-(studentNumber % 4) - 1)
                    }
                });
                studentsBySection[section].push({ id, username, first, last });
            }
        }

        // Subjects and classes
        const subjectIds = {};
        for (const [code, name, grade] of subjects) {
            subjectIds[code] = await insert(
                "INSERT INTO subjects (subject_code, subject_name, grade_level, description, status) VALUES (?, ?, ?, ?, 'active')",
                [code, name, grade, `${name} for ${grade}.`]
            );
        }

        const classRecords = [];
        for (const [code, section, teacher, schedule, status = "active"] of classes) {
            const classId = await insert(
                "INSERT INTO classes (name, subject_id, teacher_id, schedule, status) VALUES (?, ?, ?, ?, ?)",
                [section, subjectIds[code], ids[teacher], schedule, status]
            );
            const roster = [...(studentsBySection[section] ?? [])];
            // The student123 demo login also sees the STEM 11-A examples.
            if (section === "STEM 11-A" && demoStudent) roster.push({ id: demoStudent.user_id, username: "student123", demo: true });
            if (roster.length) {
                await db.query("INSERT INTO class_enrollments (class_id, student_id) VALUES ?", [roster.map((student) => [classId, student.id])]);
            }
            classRecords.push({ classId, code, section, teacherId: ids[teacher], status, roster });
        }
        const classOf = (code, section) => classRecords.find((item) => item.code === code && item.section === section);

        // Assignments, submissions and grades
        let seedIndex = 0;
        for (const record of classRecords.filter((item) => item.status === "active" && assignmentPlans[item.code])) {
            for (const [title, dueDays, points, competency, juanScore] of assignmentPlans[record.code]) {
                const due = at(dueDays, 15 - (dueDays < 0 ? 0 : 0), 59);
                const created = at(Math.min(dueDays, 0) - 7);
                const assignmentId = await insert(
                    `INSERT INTO assignments (subject_id, class_id, created_by, title, description, due_date, max_points, grading_period, competency, status, created_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, '1st Quarter', ?, 'visible', ?)`,
                    [subjectIds[record.code], record.classId, record.teacherId, title,
                        `Complete ${title.toLowerCase()} using the instructions discussed in class. Show your work clearly and submit it before the deadline.`,
                        due, points, competency, created]
                );

                const pastDue = dueDays < 0;
                for (const [position, student] of record.roster.entries()) {
                    if (student.demo) continue;
                    seedIndex += 1;
                    const isJuan = student.username === "juan.delacruz";
                    let plan = null;
                    if (pastDue) {
                        if (isJuan) plan = { graded: true, score: juanScore, late: false };
                        else if (position === record.roster.length - 1) plan = null; // missing
                        else if (position === 1) plan = { graded: false, late: true };
                        else plan = { graded: true, score: Math.round(points * (0.72 + ((seedIndex * 7) % 25) / 100)), late: false };
                    } else if (dueDays <= 3 && !isJuan && position % 2 === 0) {
                        plan = { graded: false, late: false };
                    }
                    if (!plan) continue;

                    const submittedAt = pastDue ? (plan.late ? at(dueDays, 20) : at(dueDays - 1, 14, position)) : at(-1, 16, position);
                    await db.query(
                        `INSERT INTO submissions (assignment_id, student_id, submission_text, status, attempts, score, feedback, submitted_at, checked_at, checked_by)
                         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`,
                        [assignmentId, student.id, sampleAnswer(title, seedIndex, student.first), plan.graded ? "checked" : "pending",
                            plan.graded ? Math.min(points, plan.score) : null, plan.graded ? feedbackLines[seedIndex % feedbackLines.length] : null,
                            submittedAt, plan.graded ? at(dueDays + 2) : null, plan.graded ? record.teacherId : null]
                    );
                }
            }
        }

        // Modules (first two published)
        for (const record of classRecords.filter((item) => item.status === "active" && moduleTopics[item.code])) {
            for (const [index, [title, description]] of moduleTopics[record.code].entries()) {
                await db.query(
                    "INSERT INTO modules (class_id, title, description, lessons, position, grading_period, published, created_by) VALUES (?, ?, ?, ?, ?, '1st Quarter', ?, ?)",
                    [record.classId, title, description, JSON.stringify([`${index + 1}.1 Lesson Guide`, `${index + 1}.2 Learning Activity`, `${index + 1}.3 Knowledge Check`]),
                        index + 1, index < 2 ? 1 : 0, record.teacherId]
                );
            }
        }

        // Announcements
        const oral11A = classOf("ORALCOM", "STEM 11-A");
        await db.query(
            "INSERT INTO announcements (created_by, title, content, audience, class_id, status, created_at) VALUES ?",
            [[
                [adminId, "STEM General Assembly", "The STEM assembly will be held on Friday at 9:00 AM.", "All users", null, "published", at(0, -2)],
                [adminId, "Teacher Portal Maintenance", "Teacher tools will undergo a short maintenance window after class hours.", "Teachers", null, "published", at(-1, -4)],
                [adminId, "STEM 11-A Submission Reminder", "Complete all missing first-quarter activities before the review week.", "STEM 11-A", oral11A.classId, "published", at(-14)],
                ...["STEM 11-A", "STEM 11-B", "STEM 11-C"].flatMap((section) => {
                    const record = classOf("ORALCOM", section);
                    return [
                        [ids["adrian.cruz"], "Welcome to the class workspace", "Please review the first Oral Communication module and check the posted deadlines.", section, record.classId, "published", at(0, 0, -45)],
                        [ids["adrian.cruz"], "Assignment reminder", "Bring your notes next meeting and submit pending work before the deadline.", section, record.classId, "published", at(-1)],
                    ];
                }),
            ]]
        );

        // Support concerns
        await db.query(
            "INSERT INTO support_concerns (requester_id, category, subject, details, priority, status, created_at) VALUES ?",
            [[
                [ids["juan.delacruz"], "Account access", "Unable to open uploaded module", "The PDF viewer remains blank after the module is opened.", "high", "open", at(0, -1)],
                [ids["adrian.cruz"], "Assignments and grades", "Submitted grade did not reflect", "One graded submission still appears in the ungraded counter.", "normal", "in_progress", at(-1, -5)],
                [ids["nicole.ramos"], "Technical issue", "Mobile sidebar overlap", "Navigation covered part of the course list on a smaller phone.", "normal", "resolved", at(-14)],
                [ids["maria.reyes"], "Classes and sections", "Missing STEM 11-B roster entry", "A newly enrolled student is not yet listed in the section roster.", "high", "open", at(-15)],
            ]]
        );

        // Peer Learning
        const likers = Object.values(studentsBySection).flat().map((student) => student.id);
        const addDiscussion = async ({ author, subject, type = "Question", title, body, status = "active", created, likes = 0, replies = [], reports = [] }) => {
            const discussionId = await insert(
                "INSERT INTO discussions (subject_id, created_by, title, content, type, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [subjectIds[subject], ids[author], title, body, type, status, created]
            );
            const voters = likers.filter((id) => id !== ids[author]).slice(0, likes);
            if (voters.length) await db.query("INSERT INTO discussion_likes (discussion_id, user_id) VALUES ?", [voters.map((id) => [discussionId, id])]);
            for (const reply of replies) {
                const replyId = await insert(
                    "INSERT INTO discussion_replies (discussion_id, user_id, content, status, helpful, created_at) VALUES (?, ?, ?, 'active', ?, ?)",
                    [discussionId, ids[reply.author], reply.text, reply.helpful ? 1 : 0, created]
                );
                for (const report of reply.reports ?? []) {
                    await db.query(
                        "INSERT INTO discussion_reports (discussion_id, reply_id, reported_by, reason, details, status) VALUES (?, ?, ?, ?, ?, 'pending')",
                        [discussionId, replyId, ids[report.by], report.reason, report.details]
                    );
                }
            }
            for (const report of reports) {
                await db.query(
                    "INSERT INTO discussion_reports (discussion_id, reported_by, reason, details, status) VALUES (?, ?, ?, ?, 'pending')",
                    [discussionId, ids[report.by], report.reason, report.details]
                );
            }
        };

        await addDiscussion({ author: "andrea.santos", subject: "PRECAL", title: "How do you identify the focus and directrix of a parabola?", body: "I understand the standard equation, but I still get confused when the parabola opens horizontally. Can someone share an easier way to remember the signs?", created: at(0, 0, -12), likes: 14, replies: [{ author: "miguel.reyes", text: "Check which variable is squared first. If y is squared, it opens left or right. The sign of p tells the direction.", helpful: true }] });
        await addDiscussion({ author: "joshua.cruz", subject: "ORALCOM", type: "Study Tip", title: "Simple technique for reducing speech anxiety", body: "Try practicing your opening three times while standing, then record the fourth attempt. It helped me notice filler words and improve eye contact before our performance task.", created: at(0, 0, -38), likes: 27, replies: [{ author: "bea.villanueva", text: "This worked for me too! Breathing slowly before the opening also helps." }] });
        await addDiscussion({ author: "nicole.ramos", subject: "GENBIO1", type: "Resource", title: "Cell organelles comparison chart", body: "I made a short comparison chart for plant and animal cell organelles. Sharing the main idea here: group them by energy, transport, storage, and control instead of memorizing randomly.", created: at(0, -1), likes: 19 });
        await addDiscussion({ author: "luis.navarro", subject: "ELS", type: "Idea", title: "Can we create a shared mineral identification reviewer?", body: "We could each contribute one mineral with its color, streak, hardness, and common use, then combine everything before the assessment.", created: at(-1), likes: 11 });
        await addDiscussion({ author: "andrea.santos", subject: "GENMATH", title: "How do I identify the domain of this function?", body: "I tried using the denominator restrictions but I am unsure about the square root part.", created: at(0, -2), replies: [{ author: "miguel.reyes", text: "Start by checking values that make the radicand negative." }] });
        await addDiscussion({
            author: "miguel.reyes", subject: "ORALCOM", title: "Free answers for tomorrow's graded speech quiz", body: "Message me and I will send the answer key.", created: at(0, -3),
            replies: [{ author: "juan.delacruz", text: "This should not be shared here." }],
            reports: [
                { by: "andrea.santos", reason: "Sharing answers to graded work", details: "The post offers an answer key for an upcoming graded quiz." },
                { by: "bea.villanueva", reason: "Academic dishonesty", details: "This may encourage students to cheat." },
                { by: "juan.delacruz", reason: "Inappropriate content", details: "The discussion is not appropriate for Peer Learning." },
            ]
        });
        await addDiscussion({
            author: "bea.villanueva", subject: "ELS", type: "Resource", title: "Laboratory safety reviewer", body: "Here is a summary based on our class notes and the posted module.", created: at(-1),
            replies: [{ author: "nicole.ramos", text: "Full reviewer here, just download and open it: https://free-reviewer-download.example/lab-safety.exe", reports: [{ by: "daniel.santos", reason: "Suspicious or harmful link", details: "The comment appears to refer students to an unrelated external file." }] }]
        });
        await addDiscussion({
            author: "joshua.cruz", subject: "GENMATH", type: "Resource", title: "Repeated promotional link", body: "Get free load and prizes, just log in here: https://free-load-prizes.example/claim", status: "hidden", created: at(-14),
            reports: [
                { by: "maria.reyes", reason: "Spam or unrelated content", details: "Promotional content unrelated to the lesson." },
                { by: "nicole.ramos", reason: "Suspicious or harmful link", details: "The link may be unsafe." },
            ]
        });

        // Juan's conversations
        const juan = ids["juan.delacruz"];
        const addConversation = async ({ type = "direct", name = null, creator, members, messages, juanReadUntil }) => {
            const conversationId = await insert("INSERT INTO conversations (type, name, created_by, created_at) VALUES (?, ?, ?, ?)", [type, name, creator, messages[0][2]]);
            await db.query(
                "INSERT INTO conversation_members (conversation_id, user_id, last_read_at) VALUES ?",
                [members.map((id) => [conversationId, id, id === juan ? juanReadUntil : messages.at(-1)[2]])]
            );
            await db.query(
                "INSERT INTO chat_messages (conversation_id, sender_id, body, created_at) VALUES ?",
                [messages.map(([sender, body, when]) => [conversationId, sender, body, when])]
            );
        };
        const andrea = ids["andrea.santos"], miguel = ids["miguel.reyes"], adrian = ids["adrian.cruz"], maria = ids["maria.reyes"];
        await addConversation({ creator: andrea, members: [juan, andrea], juanReadUntil: at(0, 0, -30), messages: [[andrea, "Hi Juan! Tapos mo na ba yung worksheet sa Pre-Calculus?", at(0, 0, -25)], [juan, "Almost done. Yung last three problems na lang.", at(0, 0, -22)], [andrea, "May reviewer ka na sa Pre-Calculus?", at(0, 0, -18)]] });
        await addConversation({ creator: adrian, members: [juan, adrian], juanReadUntil: at(-1), messages: [[adrian, "Good morning, Juan. Please check the updated speech guide before Friday.", at(0, 0, -102)]] });
        await addConversation({
            type: "group", name: "STEM 11-A Group", creator: adrian,
            members: [adrian, ...studentsBySection["STEM 11-A"].map((student) => student.id)], juanReadUntil: at(-2),
            messages: [[adrian, "Welcome to STEM 11-A Group!", at(-3)], [adrian, "Reminder: group consultation after class today.", at(-1, 0, -30)], [miguel, "Meeting tayo after class.", at(-1, 0, -20)]]
        });
        await addConversation({ creator: juan, members: [juan, miguel], juanReadUntil: at(0), messages: [[juan, "Pa-send naman ng notes sa GenMath.", at(-1, -2)], [miguel, "Sige, send ko mamaya.", at(-1, -1)]] });
        await addConversation({ creator: maria, members: [juan, maria], juanReadUntil: at(0), messages: [[maria, "Your worksheet was received.", at(-4)]] });

        // Juan's notifications
        await db.query(
            "INSERT INTO notifications (user_id, title, message, category, link_page, course_code, course_tab, is_read, created_at) VALUES ?",
            [[
                [juan, "Earth and Life Science", "Due soon: Mineral Identification Report", "Assignment", "Modules", "ELS", "Assignments", 0, at(0, 0, -10)],
                [juan, "General Mathematics", "New module published: Rational Functions", "Course", "Modules", "GENMATH", "Modules", 0, at(0, -1)],
                [juan, "Oral Communication", "Your work was graded: 45/50", "Grade", "Modules", "ORALCOM", "Assignments", 0, at(0, -20)],
                [juan, "School announcement", "STEM General Assembly", "Announcement", null, null, null, 1, at(-3)],
                [juan, "Peer Learning", "Miguel Reyes replied to a discussion you follow.", "Community", "Peer Learning", null, null, 1, at(-4)],
            ]]
        );

        // Admin activity log
        await db.query(
            "INSERT INTO activity_logs (actor_id, action, target, category, created_at) VALUES ?",
            [[
                [adminId, "Class created", "STEM 12-B • Personal Development", "Class", at(-15)],
                [adminId, "Account deactivated", "Bea Villanueva", "User", at(-14)],
                [adminId, "Content hidden", "Functions Problem Set", "Content", at(-1, -3)],
                [adminId, "Support concern updated", "Adrian Cruz • In Progress", "Support", at(-1, -2)],
                [adminId, "Announcement posted", "STEM General Assembly", "Announcement", at(0, -2)],
            ]]
        );

        await db.commit();

        const studentTotal = Object.values(sections).flat().length;
        console.log(`Added example data: ${teachers.length} teachers, ${studentTotal} students, ${subjects.length} subjects, ${classes.length} classes.`);
        console.log(`Log in with any example account, e.g. adrian.cruz or juan.delacruz, password ${password}.`);
    } catch (error) {
        await db.rollback().catch(() => {});
        throw error;
    }
}

// Step 2: the teacher portal's examples.
async function addTeacherExamples(db) {
    try {
        const [users] = await db.query("SELECT user_id, username, first_name, last_name FROM users");
        const ids = Object.fromEntries(users.map((user) => [user.username, user.user_id]));
        const nameOf = (userId) => {
            const user = users.find((item) => item.user_id === userId);
            return `${user.first_name} ${user.last_name}`;
        };
        const [[admin]] = await db.query("SELECT user_id FROM users WHERE role = 'admin' AND status = 'active' ORDER BY user_id LIMIT 1");
        const [demoTeachers] = await db.query(
            "SELECT user_id FROM users WHERE role = 'teacher' AND (email = 'teacher123@srtvhs.edu.ph' OR username = 'teacher123') ORDER BY user_id"
        );
        const demoIds = demoTeachers.map((row) => row.user_id);
        const adrian = ids["adrian.cruz"];

        // The example classes from step 1, matched by subject, section and main teacher.
        const [classRows] = await db.query(
            `SELECT c.class_id, c.name, c.teacher_id, s.subject_code, s.subject_name
             FROM classes c JOIN subjects s ON s.subject_id = c.subject_id
             WHERE c.status = 'active'`
        );
        const exampleClass = (code, section) => {
            const [, , teacher] = classes.find(([planCode, planSection]) => planCode === code && planSection === section);
            const record = classRows.find((row) => row.subject_code === code && row.name === section && row.teacher_id === ids[teacher]);
            if (!record) throw new Error(`the example class ${code} ${section} is missing or inactive.`);
            return record;
        };
        const loadClasses = teachingLoad.map(([code, section]) => exampleClass(code, section));
        const activeClasses = classes
            .filter(([, , , , status = "active"]) => status === "active")
            .map(([code, section]) => exampleClass(code, section));

        await db.beginTransaction();

        // Co-teachers: Adrian and the demo logins handle the whole teaching load.
        const coTeaching = [];
        for (const record of loadClasses) {
            for (const teacherId of [adrian, ...demoIds]) {
                if (teacherId !== record.teacher_id) coTeaching.push([record.class_id, teacherId]);
            }
        }
        await db.query("INSERT IGNORE INTO class_co_teachers (class_id, teacher_id) VALUES ?", [coTeaching]);
        const handles = (teacherId, classId) =>
            classRows.some((row) => row.class_id === classId && row.teacher_id === teacherId)
            || coTeaching.some(([coClassId, coTeacherId]) => coClassId === classId && coTeacherId === teacherId);

        // The demo logins take the old example teacher's profile where theirs is empty.
        if (demoIds.length) {
            await db.query(
                `INSERT INTO user_profiles (user_id, class_name, assignment, office_hours, bio) VALUES ?
                 ON DUPLICATE KEY UPDATE
                    class_name = COALESCE(class_name, VALUES(class_name)),
                    assignment = COALESCE(assignment, VALUES(assignment)),
                    office_hours = COALESCE(office_hours, VALUES(office_hours)),
                    bio = COALESCE(bio, VALUES(bio))`,
                [demoIds.map((userId) => [userId, teachers[0].advisory, teachers[0].assignment, teachers[0].officeHours, teachers[0].bio])]
            );
        }

        // The two class announcements every class showed (step 1 posted Oral Communication's).
        const announcementRows = activeClasses
            .filter((record) => record.subject_code !== "ORALCOM")
            .flatMap((record) => [
                [record.teacher_id, "Welcome to the class workspace", `Please review the first ${record.subject_name} module and check the posted deadlines.`, record.name, record.class_id, "published", at(0, 0, -45)],
                [record.teacher_id, "Assignment reminder", "Bring your notes next meeting and submit pending work before the deadline.", record.name, record.class_id, "published", at(-1)],
            ]);
        await db.query(
            "INSERT INTO announcements (created_by, title, content, audience, class_id, status, created_at) VALUES ?",
            [announcementRows]
        );

        // Notifications: the latest work to review, the faculty notice and a reported post.
        const [pending] = await db.query(
            `SELECT sub.submitted_at, a.class_id, a.assignment_id, a.title, c.name AS class_name, s.subject_code, u.first_name, u.last_name
             FROM submissions sub
             JOIN assignments a ON a.assignment_id = sub.assignment_id
             JOIN classes c ON c.class_id = a.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             JOIN users u ON u.user_id = sub.student_id
             WHERE sub.status = 'pending' AND a.status = 'visible'
             ORDER BY sub.submitted_at DESC, sub.submission_id DESC`
        );
        const notified = [...new Set([adrian, ids["maria.reyes"], ids["daniel.santos"], ids["carlo.mendoza"], ids["angela.flores"], ids["paolo.garcia"], ...demoIds])];
        const notificationRows = notified.flatMap((teacherId) => [
            ...pending
                .filter((item) => handles(teacherId, item.class_id))
                .slice(0, 3)
                .map((item, index) => [teacherId, `${item.class_name} • ${item.subject_code}`, `${item.first_name} ${item.last_name} submitted ${item.title}`, "Assignment", "Assignments", item.class_id, item.assignment_id, index < 2 ? 0 : 1, item.submitted_at]),
            [teacherId, "Peer Learning", "A discussion in Oral Communication was reported for review.", "Community", "Peer Learning", null, null, 1, at(0, -3)],
            [teacherId, "School announcement", "Teacher Portal Maintenance", "Announcement", null, null, null, 1, at(-1, -4)],
        ]);
        await db.query(
            "INSERT INTO notifications (user_id, title, message, category, link_page, class_id, assignment_id, is_read, created_at) VALUES ?",
            [notificationRows]
        );

        // Chats. `readUntil` leaves the later messages unread for that person.
        const addChat = async ({ members, messages, readUntil = {} }) => {
            const conversationId = (await db.query(
                "INSERT INTO conversations (type, name, created_by, created_at) VALUES ('direct', NULL, ?, ?)",
                [messages[0][0], messages[0][2]]
            ))[0].insertId;
            await db.query(
                "INSERT INTO conversation_members (conversation_id, user_id, last_read_at) VALUES ?",
                [members.map((userId) => [conversationId, userId, readUntil[userId] ?? messages.at(-1)[2]])]
            );
            await db.query(
                "INSERT INTO chat_messages (conversation_id, sender_id, body, created_at) VALUES ?",
                [messages.map(([sender, body, when]) => [conversationId, sender, body, when])]
            );
        };
        const andrea = ids["andrea.santos"], miguel = ids["miguel.reyes"];
        for (const teacherId of [adrian, ...demoIds]) {
            await addChat({
                members: [andrea, teacherId], readUntil: { [teacherId]: at(0, -2, -50) },
                messages: [
                    [andrea, "Good afternoon! Is the speech outline format the one in Module 2?", at(0, -3)],
                    [teacherId, "Yes, Andrea. Follow the template in Module 2 and keep it to one page.", at(0, -2, -50)],
                    [andrea, "Thank you! I will submit it tonight.", at(0, 0, -40)],
                ]
            });
            await addChat({
                members: [miguel, teacherId], readUntil: { [teacherId]: at(0, -2) },
                messages: [[miguel, "Good morning! May I submit the Audience Analysis Worksheet tomorrow? I was absent yesterday.", at(0, -1)]]
            });
        }
        await addChat({
            members: [ids["maria.reyes"], adrian],
            messages: [
                [ids["maria.reyes"], "Can we align the STEM 11-A performance tasks so they do not fall on the same week?", at(-1, -3)],
                [adrian, "Sure. I will move the Prepared Speech Performance to next week.", at(-1, -2)],
            ]
        });
        for (const teacherId of demoIds) {
            await addChat({
                members: [adrian, teacherId],
                messages: [
                    [adrian, "Hi! I added you to the STEM 11-A group chat. The class schedules are on the Classes page.", at(-2)],
                    [teacherId, "Thanks! I will check the pending submissions today.", at(-2, 1)],
                ]
            });
        }
        // One message from a student for each of the other example teachers.
        const studentMessages = [
            ["noel.santos", "maria.reyes", "Good afternoon! Is the Graphing Worksheet due on Thursday?", at(0, -4)],
            ["hannah.lim", "daniel.santos", "Can we use colored pencils for the ecosystem diagram?", at(0, -5)],
            ["mika.torres", "carlo.mendoza", "I submitted my Personal Timeline. Thank you for the extra day!", at(-1, -6)],
            ["luis.navarro", "angela.flores", "Is the Parabola Problem Set individual work or by pair?", at(0, -6)],
            ["sofia.castillo", "paolo.garcia", "Will we use the microscopes in tomorrow's lab?", at(0, -7)],
        ];
        for (const [student, teacher, body, when] of studentMessages) {
            await addChat({ members: [ids[student], ids[teacher]], readUntil: { [ids[teacher]]: at(-3) }, messages: [[ids[student], body, when]] });
        }

        // The demo logins join Adrian's STEM 11-A group chat.
        const [[group]] = await db.query(
            "SELECT conversation_id FROM conversations WHERE type = 'group' AND name = 'STEM 11-A Group' AND created_by = ? ORDER BY conversation_id LIMIT 1",
            [adrian]
        );
        if (group && demoIds.length) {
            await db.query(
                "INSERT IGNORE INTO conversation_members (conversation_id, user_id, last_read_at) VALUES ?",
                [demoIds.map((userId) => [group.conversation_id, userId, at(-2)])]
            );
        }

        await db.query(
            "INSERT INTO activity_logs (actor_id, action, target, category, created_at) VALUES ?",
            [[adrian, ...demoIds].map((teacherId) => [
                admin?.user_id ?? null, "Co-teachers assigned",
                `${nameOf(teacherId)} • ${coTeaching.filter(([, coTeacherId]) => coTeacherId === teacherId).length} classes`, "Class", at(0, 0, -5)
            ])]
        );

        await db.commit();

        console.log(`Added teacher examples: Adrian Cruz and ${demoIds.length} demo teacher login(s) now handle ${loadClasses.length} classes; ${announcementRows.length} class announcements, ${notificationRows.length} notifications.`);
    } catch (error) {
        await db.rollback().catch(() => {});
        throw error;
    }
}

// The second demo pair gets the same classes as the first, so student456 is
// student123's classmate and teacher456 co-teaches with teacher123. Runs
// every time and only adds what is missing.
async function linkSecondDemoLogins(db) {
    const [[student]] = await db.query("SELECT user_id FROM users WHERE username = 'student456'");
    const [[teacher]] = await db.query("SELECT user_id FROM users WHERE username = 'teacher456'");
    if (student) {
        await db.query(
            `INSERT IGNORE INTO class_enrollments (class_id, student_id)
             SELECT e.class_id, ? FROM class_enrollments e JOIN users u ON u.user_id = e.student_id
             WHERE u.username = 'student123'`,
            [student.user_id]
        );
        await db.query(
            `INSERT INTO user_profiles (user_id, class_name)
             SELECT ?, p.class_name FROM user_profiles p JOIN users u ON u.user_id = p.user_id WHERE u.username = 'student123'
             ON DUPLICATE KEY UPDATE class_name = COALESCE(user_profiles.class_name, VALUES(class_name))`,
            [student.user_id]
        );
    }
    if (teacher) {
        await db.query(
            `INSERT IGNORE INTO class_co_teachers (class_id, teacher_id)
             SELECT ct.class_id, ? FROM class_co_teachers ct JOIN users u ON u.user_id = ct.teacher_id
             WHERE u.username = 'teacher123'`,
            [teacher.user_id]
        );
        await db.query(
            `INSERT INTO user_profiles (user_id, class_name, assignment, office_hours, bio)
             SELECT ?, p.class_name, p.assignment, p.office_hours, p.bio
             FROM user_profiles p JOIN users u ON u.user_id = p.user_id WHERE u.username = 'teacher123'
             ON DUPLICATE KEY UPDATE
                class_name = COALESCE(user_profiles.class_name, VALUES(class_name)),
                assignment = COALESCE(user_profiles.assignment, VALUES(assignment)),
                office_hours = COALESCE(user_profiles.office_hours, VALUES(office_hours)),
                bio = COALESCE(user_profiles.bio, VALUES(bio))`,
            [teacher.user_id]
        );
    }
    if (student || teacher) console.log("Second demo logins: student456 shares student123's classes, teacher456 shares teacher123's.");
}

async function seed() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT,
        timezone: process.env.DB_TIMEZONE || "+08:00"
    });
    await db.query("SET time_zone = ?", [process.env.DB_TIMEZONE || "+08:00"]);

    try {
        const [[schoolDone]] = await db.query("SELECT user_id FROM users WHERE username = 'adrian.cruz'");
        if (schoolDone) console.log("School examples are already in the database.");
        else await addSchoolExamples(db);

        const [[teacherDone]] = await db.query(
            "SELECT 1 AS done FROM class_co_teachers ct JOIN users u ON u.user_id = ct.teacher_id WHERE u.username = 'adrian.cruz' LIMIT 1"
        );
        if (teacherDone) console.log("Teacher examples are already in the database.");
        else await addTeacherExamples(db);

        await linkSecondDemoLogins(db);
    } finally {
        await db.end();
    }
}

seed().catch((error) => {
    console.error("Adding example data failed (the step that failed was not saved):", error.message);
    process.exit(1);
});
