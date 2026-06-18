const fs = require('fs');
const path = require('path');
const docx = require('docx');

const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    ImageRun,
    AlignmentType,
    PageBreak
} = docx;

const font = "Arial";
const navyColor = "1B365D";
const darkColor = "2D3748";
const lightColor = "718096";

function p(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.LEFT,
        spacing: { before: 120, after: 120, line: 360 }, // 1.5 line spacing
        children: [
            new TextRun({
                text: text,
                font: font,
                size: options.size || 22, // 11pt default
                color: darkColor,
                bold: options.bold || false,
                italic: options.italic || false
            })
        ]
    });
}

function pageBreak() {
    return new Paragraph({
        children: [new PageBreak()]
    });
}

function h1(text) {
    return new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { before: 240, after: 120 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: text,
                font: font,
                size: 28, // 14pt
                bold: true,
                color: navyColor
            })
        ]
    });
}

// Map of page indices to details
const pageDetails = {
    1: {
        title: "1. Public Seat Lookup Panel",
        desc: "This page functions as the public landing interface of the Exam Seating Portal. Students can enter their registration number to query exam seating assignments without requiring an account. This features real-time search queries and avoids physical notice board crowding on examination days."
    },
    2: {
        title: "2. Secure User Authentication Screen",
        desc: "The centralized authentication screen handles dual-role sign-in gates for students and administrators. Secure credentials validation is executed on the Express server using bcrypt hashing and JWT tokens stored inside HttpOnly SameSite cookies."
    },
    3: {
        title: "3. Student Dashboard Seating Lookups",
        desc: "The private student dashboard displays the examination schedules, subject codes, physical room locations, floor directories, building blocks, and exact seating arrangement coordinates of the logged-in student."
    },
    4: {
        title: "4. Interactive CGPA & GPA Calculator",
        desc: "The student dashboard includes an interactive GPA & CGPA calculator. Students can select their current semester, add course credit points, input grades, and instantly calculate their academic progress metrics with a modern responsive UI."
    },
    5: {
        title: "5. Administrator Console — Systems Dashboard",
        desc: "The main administrator workspace compiles statistical indices of the examination system. It provides real-time counts of total student rosters, classrooms capacity bounds, examination schedules, notice dispatches, and pending support inquiries."
    },
    6: {
        title: "6. Administrator Console — Room Configurations",
        desc: "This control panel enables administrators to create, update, and manage examination halls. Admins define the classroom name, floor directory, building block, and maximum seating capacities."
    },
    7: {
        title: "7. Administrator Console — Student Database Manager",
        desc: "The student registry panel handles individual candidate enrollment, database details retrieval, and bulk data loading using standard CSV spreadsheet file uploads."
    },
    8: {
        title: "8. Administrator Console — Examination Timetable Scheduler",
        desc: "Enables scheduling of Anna University examinations. Admins define subject titles, course codes, exam dates, session intervals (morning/afternoon), and targeted student semesters."
    },
    9: {
        title: "9. Administrator Console — Seating Assignment Engine",
        desc: "The core seating generation interface. Admins trigger the automated allocation engine, which checks database bounds and maps students to physical desks across halls while avoiding capacity clashes."
    },
    10: {
        title: "10. Administrator Console — Notice Dispatch Board",
        desc: "Enables administrators to write and dispatch system notices. Notices appear instantly on the student portal notification feed, replacing outdated bulletin board announcements."
    },
    11: {
        title: "11. Administrator Console — Seating Conflict Support Queries",
        desc: "A query handling system where admins manage student feedback tickets. Admins can view seating issues and resolve them by updating the query status directly."
    }
};

const artifactDir = 'C:\\Users\\shuai\\.gemini\\antigravity-ide\\brain\\87ebb58c-ea20-4aef-a0e8-70744d9a9b91';
const workspaceDir = __dirname;
const files = fs.readdirSync(artifactDir);
const screenshots = {};

files.forEach(file => {
    if (file.startsWith('screenshot_') && file.endsWith('.png')) {
        const match = file.match(/^screenshot_(\d\d)_[a-zA-Z0-9_]+\.png$/);
        if (match) {
            const index = parseInt(match[1], 10);
            screenshots[index] = path.join(artifactDir, file);
        }
    }
});

console.log('Resolving screenshots from:', artifactDir);
console.log('Detected files:', screenshots);

const docNodes = [];

// Cover Page
docNodes.push(
    new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 120 },
        children: [
            new TextRun({
                text: "PRIYADARSHINI ENGINEERING COLLEGE\n",
                font: font,
                size: 32, // 16pt
                bold: true,
                color: navyColor
            }),
            new TextRun({
                text: "Approved by AICTE, Affiliated to Anna University\nVaniyambadi, Tirupattur District, Tamil Nadu\n\n\n\n",
                font: font,
                size: 20, // 10pt
                color: lightColor
            }),
            new TextRun({
                text: "DEPARTMENT OF COMPUTER APPLICATIONS (MCA)\n\n\n",
                font: font,
                size: 22,
                bold: true,
                color: darkColor
            }),
            new TextRun({
                text: "SYSTEM INTERFACE SCREENSHOTS PORTFOLIO\n\n",
                font: font,
                size: 24,
                bold: true,
                color: lightColor
            }),
            new TextRun({
                text: "EXAM HALL SEATING ARRANGEMENT SYSTEM\n\n\n\n",
                font: font,
                size: 36, // 18pt
                bold: true,
                color: navyColor
            }),
            new TextRun({
                text: "Submitted by:\n",
                font: font,
                size: 20,
                bold: true,
                color: darkColor
            }),
            new TextRun({
                text: "MD SUHAIB V\n\n\n\n",
                font: font,
                size: 24,
                bold: true,
                color: navyColor
            }),
            new TextRun({
                text: "Academic Year: 2025 - 2026",
                font: font,
                size: 22,
                bold: true,
                color: darkColor
            })
        ]
    }),
    pageBreak()
);

// Add screenshots to document
for (let i = 1; i <= 11; i++) {
    const imgPath = screenshots[i];
    const details = pageDetails[i];
    
    if (!imgPath) {
        console.error(`Screenshot index ${i} is missing!`);
        continue;
    }
    
    docNodes.push(
        h1(details.title),
        p(details.desc),
        new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 180, after: 180 },
            children: [
                new ImageRun({
                    data: fs.readFileSync(imgPath),
                    transformation: {
                        width: 500,
                        height: 320
                    }
                })
            ]
        })
    );
    
    if (i < 11) {
        docNodes.push(pageBreak());
    }
}

const doc = new Document({
    sections: [
        {
            properties: {
                page: {
                    size: {
                        width: 11906, // A4 width
                        height: 16838 // A4 height
                    },
                    margin: {
                        top: 1440,
                        bottom: 1440,
                        left: 1440,
                        right: 1440
                    }
                }
            },
            children: docNodes
        }
    ]
});

console.log('Writing file: SCREENSHOT.docx & screenshots.docx');
Packer.toBuffer(doc).then((buffer) => {
    fs.writeFileSync(path.join(workspaceDir, 'SCREENSHOT.docx'), buffer);
    fs.writeFileSync(path.join(workspaceDir, 'screenshots.docx'), buffer);
    console.log('Success! Files saved as SCREENSHOT.docx and screenshots.docx');
}).catch((err) => {
    console.error('Error writing document:', err);
});
