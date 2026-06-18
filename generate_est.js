const fs = require('fs');
const path = require('path');
const docx = require('docx');

const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    HeadingLevel,
    AlignmentType,
    WidthType,
    BorderStyle,
    PageBreak,
    ImageRun
} = docx;

const font = "Times New Roman";
const tamilFont = "AkrutiTml1";
const navyColor = "1B365D";
const darkColor = "2D3748";
const lightColor = "718096";

// Helper for paragraph formatting
function p(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.LEFT,
        spacing: { before: 120, after: 120, line: 360 }, // 1.5 line spacing
        children: [
            new TextRun({
                text: text,
                font: options.font || font,
                size: options.size || 26, // 13pt default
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

function h1(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.CENTER,
        spacing: { before: 240, after: 180 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: text,
                font: options.font || font,
                size: options.size || 32, // 16pt for Chapter headings
                bold: true,
                color: navyColor
            })
        ]
    });
}

function h2(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.LEFT,
        spacing: { before: 180, after: 100 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: text,
                font: options.font || font,
                size: options.size || 28, // 14pt
                bold: true,
                color: darkColor
            })
        ]
    });
}

function h3(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.LEFT,
        spacing: { before: 120, after: 60 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: text,
                font: options.font || font,
                size: options.size || 26, // 13pt
                bold: true,
                color: lightColor
            })
        ]
    });
}

// Helper for lists / bullet points
function bullet(text) {
    return new Paragraph({
        bullet: { level: 0 },
        spacing: { before: 60, after: 60, line: 280 },
        children: [
            new TextRun({
                text: text,
                font: font,
                size: 26, // 13pt default
                color: darkColor
            })
        ]
    });
}

// Helper for source code blocks
function codeBlock(codeText) {
    const lines = codeText.split('\n');
    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
            top: { style: BorderStyle.NONE },
            bottom: { style: BorderStyle.NONE },
            left: { style: BorderStyle.NONE },
            right: { style: BorderStyle.NONE },
            insideHorizontal: { style: BorderStyle.NONE },
            insideVertical: { style: BorderStyle.NONE }
        },
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        margins: { top: 40, bottom: 40, left: 40, right: 40 },
                        children: lines.map(line => new Paragraph({
                            spacing: { before: 20, after: 20, line: 200 },
                            children: [
                                new TextRun({
                                    text: line,
                                    font: "Consolas",
                                    size: 19, // ~9.5pt
                                    color: "000000"
                                })
                            ]
                        }))
                    })
                ]
            })
        ]
    });
}

// Helper for schema tables
function schemaTable(headers, rows) {
    const tableHeaderCells = headers.map(h => new TableCell({
        shading: { fill: navyColor },
        margins: { top: 120, bottom: 120, left: 120, right: 120 },
        children: [
            new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                    new TextRun({
                        text: h,
                        font: font,
                        size: 20,
                        bold: true,
                        color: "FFFFFF"
                    })
                ]
            })
        ]
    }));

    const tableRows = [
        new TableRow({
            children: tableHeaderCells,
            tableHeader: true
        })
    ];

    rows.forEach((row, idx) => {
        const rowShading = (idx % 2 === 0) ? "FFFFFF" : "F7FAFC";
        const rowCells = row.map(cellText => new TableCell({
            shading: { fill: rowShading },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
                new Paragraph({
                    alignment: AlignmentType.LEFT,
                    children: [
                        new TextRun({
                            text: cellText || "",
                            font: font,
                            size: 20,
                            color: darkColor
                        })
                    ]
                })
            ]
        }));
        tableRows.push(new TableRow({ children: rowCells }));
    });

    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E0" },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E0" },
            left: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E0" },
            right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E0" },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" }
        },
        rows: tableRows
    });
}

// Helper for Table of Contents table
function tocTable(rows) {
    const tableHeaderCells = [
        new TableCell({
            width: { size: 15, type: WidthType.PERCENTAGE },
            margins: { top: 120, bottom: 120, left: 120, right: 120 },
            children: [
                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                        new TextRun({
                            text: "CHAPTER NO",
                            font: font,
                            size: 20,
                            bold: true,
                            color: navyColor
                        })
                    ]
                })
            ]
        }),
        new TableCell({
            width: { size: 70, type: WidthType.PERCENTAGE },
            margins: { top: 120, bottom: 120, left: 120, right: 120 },
            children: [
                new Paragraph({
                    alignment: AlignmentType.LEFT,
                    children: [
                        new TextRun({
                            text: "TITLE",
                            font: font,
                            size: 20,
                            bold: true,
                            color: navyColor
                        })
                    ]
                })
            ]
        }),
        new TableCell({
            width: { size: 15, type: WidthType.PERCENTAGE },
            margins: { top: 120, bottom: 120, left: 120, right: 120 },
            children: [
                new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                        new TextRun({
                            text: "PAGE NO",
                            font: font,
                            size: 20,
                            bold: true,
                            color: navyColor
                        })
                    ]
                })
            ]
        })
    ];

    const tableRows = [
        new TableRow({
            children: tableHeaderCells,
            tableHeader: true
        })
    ];

    rows.forEach((row) => {
        const titleIndent = row.indent ? "    ".repeat(row.indent) : "";
        const cell1 = new TableCell({
            width: { size: 15, type: WidthType.PERCENTAGE },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: [
                new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                        new TextRun({
                            text: row.ch || "",
                            font: font,
                            size: row.bold ? 22 : 20,
                            bold: row.bold || false,
                            color: darkColor
                        })
                    ]
                })
            ]
        });

        const cell2 = new TableCell({
            width: { size: 70, type: WidthType.PERCENTAGE },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: [
                new Paragraph({
                    alignment: AlignmentType.LEFT,
                    children: [
                        new TextRun({
                            text: titleIndent + row.title,
                            font: row.font || font,
                            size: row.bold ? 22 : 20,
                            bold: row.bold || false,
                            color: darkColor
                        })
                    ]
                })
            ]
        });

        const cell3 = new TableCell({
            width: { size: 15, type: WidthType.PERCENTAGE },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: [
                new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                        new TextRun({
                            text: row.page || "",
                            font: font,
                            size: row.bold ? 22 : 20,
                            bold: row.bold || false,
                            color: darkColor
                        })
                    ]
                })
            ]
        });

        tableRows.push(new TableRow({ children: [cell1, cell2, cell3] }));
    });

    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
            top: { style: BorderStyle.NONE },
            bottom: { style: BorderStyle.NONE },
            left: { style: BorderStyle.NONE },
            right: { style: BorderStyle.NONE },
            insideHorizontal: { style: BorderStyle.DOTTED, size: 4, color: "CBD5E0" },
            insideVertical: { style: BorderStyle.NONE }
        },
        rows: tableRows
    });
}

const tocRows = [
    { ch: "I", title: "ABSTRACT", page: "iv" },
    { ch: "II", title: "திட்ட சுருக்கம்", page: "v", font: tamilFont },
    { ch: "", title: "TABLE OF CONTENTS", page: "vi" },
    { ch: "III", title: "LIST OF FIGURES", page: "x" },
    { ch: "IV", title: "LIST OF TABLES", page: "xi" },
    { ch: "1", title: "INTRODUCTION", page: "1", bold: true },
    { ch: "", title: "1.1 OBJECTIVES OF THE PROJECT", page: "1", indent: 1 },
    { ch: "", title: "1.2 ABOUT THE PROJECT", page: "2", indent: 1 },
    { ch: "2", title: "ORGANIZATION PROFILE", page: "3", bold: true },
    { ch: "", title: "2.1 ABOUT THE ORGANIZATION", page: "3", indent: 1 },
    { ch: "3", title: "SYSTEM ANALYSIS", page: "4", bold: true },
    { ch: "", title: "3.1 EXISTING SYSTEM", page: "4", indent: 1 },
    { ch: "", title: "3.2 PROPOSED SYSTEM", page: "5", indent: 1 },
    { ch: "", title: "3.3 METHODOLOGY", page: "6", indent: 1 },
    { ch: "4", title: "SYSTEM CONFIGURATION", page: "10", bold: true },
    { ch: "", title: "4.1 HARDWARE SPECIFICATION", page: "10", indent: 1 },
    { ch: "", title: "4.2 SOFTWARE SPECIFICATION", page: "10", indent: 1 },
    { ch: "", title: "4.3 SOFTWARE DESCRIPTION", page: "11", indent: 1 },
    { ch: "5", title: "SYSTEM DESIGN", page: "17", bold: true },
    { ch: "", title: "5.1 SYSTEM ARCHITECTURE", page: "17", indent: 1 },
    { ch: "", title: "5.2 DATA FLOW DIAGRAM", page: "18", indent: 1 },
    { ch: "", title: "5.3 ER DIAGRAM", page: "20", indent: 1 },
    { ch: "", title: "5.4 UML DIAGRAM", page: "22", indent: 1 },
    { ch: "", title: "5.4.1 USE CASE DIAGRAM", page: "22", indent: 2 },
    { ch: "", title: "5.4.2 CLASS DIAGRAM", page: "23", indent: 2 },
    { ch: "", title: "5.4.3 ACTIVITY DIAGRAM", page: "24", indent: 2 },
    { ch: "", title: "5.4.4 SEQUENCE DIAGRAM", page: "25", indent: 2 },
    { ch: "", title: "5.5 DATABASE DESIGN", page: "26", indent: 1 },
    { ch: "6", title: "PROJECT DESCRIPTION", page: "30", bold: true },
    { ch: "", title: "6.1 PROBLEM DEFINITION", page: "30", indent: 1 },
    { ch: "", title: "6.2 MODULE DESCRIPTION", page: "32", indent: 1 },
    { ch: "7", title: "SOFTWARE TESTING", page: "33", bold: true },
    { ch: "", title: "7.1 INTRODUCTION", page: "33", indent: 1 },
    { ch: "", title: "7.2 BLACK BOX TESTING", page: "33", indent: 1 },
    { ch: "", title: "7.3 WHITE BOX TESTING", page: "34", indent: 1 },
    { ch: "", title: "7.4 SYSTEM TESTING", page: "34", indent: 1 },
    { ch: "", title: "7.5 UNIT TESTING", page: "34", indent: 1 },
    { ch: "", title: "7.6 INTEGRATION TESTING", page: "35", indent: 1 },
    { ch: "", title: "7.7 USER ACCEPTANCE TESTING", page: "35", indent: 1 },
    { ch: "", title: "7.8 PERFORMANCE TESTING", page: "35", indent: 1 },
    { ch: "", title: "7.9 REGRESSION TESTING", page: "35", indent: 1 },
    { ch: "", title: "7.10 SECURITY TESTING", page: "36", indent: 1 },
    { ch: "", title: "7.11 COMPATIBILITY TESTING", page: "36", indent: 1 },
    { ch: "", title: "7.12 ADAPTIVE MAINTENANCE", page: "36", indent: 1 },
    { ch: "", title: "7.13 PERFECTIVE MAINTENANCE", page: "36", indent: 1 },
    { ch: "", title: "7.14 PREVENTIVE MAINTENANCE", page: "37", indent: 1 },
    { ch: "", title: "7.15 MAINTENANCE ACTIVITIES", page: "37", indent: 1 },
    { ch: "", title: "7.16 FUNCTIONAL TEST", page: "38", indent: 1 },
    { ch: "8", title: "CONCLUSION", page: "51", bold: true },
    { ch: "9", title: "FURTHER ENHANCEMENT", page: "52", bold: true },
    { ch: "10", title: "APPENDICES", page: "53", bold: true },
    { ch: "", title: "10.1 SAMPLE CODE", page: "53", indent: 1 },
    { ch: "", title: "10.2 SCREEN SHOTS", page: "84", indent: 1 },
    { ch: "11", title: "REFERENCES", page: "89", bold: true },
    { ch: "", title: "11.1 WEB REFERENCE", page: "89", indent: 1 },
    { ch: "", title: "11.2 BOOK REFERENCE", page: "89", indent: 1 }
];

// Helper to embed images
function embedDiagram(filename, title) {
    const imgPath = path.join(__dirname, 'diagrams', filename);
    if (!fs.existsSync(imgPath)) {
        console.error(`Missing diagram image at: ${imgPath}`);
        return p(`[Error: Diagram image '${filename}' not found]`, { bold: true });
    }
    
    return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 180, after: 180 },
        children: [
            new ImageRun({
                data: fs.readFileSync(imgPath),
                transformation: {
                    width: 450,
                    height: 250
                }
            }),
            new TextRun({
                text: `\nFigure: ${title}`,
                font: font,
                size: 20,
                italic: true,
                color: lightColor
            })
        ]
    });
}

// Helper to parse existing test cases from DOCX
function parseTestCases() {
    const docxPath = path.join(__dirname, 'Exam_Seating_System_Test_Cases.docx');
    const tempZip = path.join(__dirname, 'temp_cases_est.zip');
    fs.copyFileSync(docxPath, tempZip);
    
    const destPath = path.join(__dirname, 'temp_extracted_cases_est');
    if (fs.existsSync(destPath)) {
        fs.rmSync(destPath, { recursive: true, force: true });
    }
    
    const execSync = require('child_process').execSync;
    execSync(`powershell -Command "Expand-Archive -Path '${tempZip}' -DestinationPath '${destPath}' -Force"`);
    fs.unlinkSync(tempZip);
    
    const xmlPath = path.join(destPath, 'word', 'document.xml');
    const parsedTables = [];
    
    if (fs.existsSync(xmlPath)) {
        const xml = fs.readFileSync(xmlPath, 'utf8');
        const tblRegex = /<w:tbl[^>]*>(.*?)<\/w:tbl>/gs;
        const tables = xml.match(tblRegex) || [];
        
        for (let i = 1; i < tables.length; i++) {
            const rows = tables[i].match(/<w:tr[^>]*>(.*?)<\/w:tr>/gs) || [];
            const tableData = [];
            rows.forEach(row => {
                const cells = row.match(/<w:tc[^>]*>(.*?)<\/w:tc>/gs) || [];
                const cellTexts = cells.map(cell => {
                    const tMatches = cell.match(/<w:t[^>]*>(.*?)<\/w:t>/g) || [];
                    return tMatches.map(m => m.replace(/<[^>]+>/g, '')).join('');
                });
                tableData.push(cellTexts);
            });
            parsedTables.push(tableData);
        }
    }
    
    if (fs.existsSync(destPath)) {
        fs.rmSync(destPath, { recursive: true, force: true });
    }
    
    return parsedTables;
}

// Main logic
console.log('Parsing functional test cases for est.docx...');
const testCases = parseTestCases();
console.log(`Successfully parsed ${testCases.length} test cases.`);

// Read actual source code files from workspace
console.log('Reading database schema...');
const schemaSql = fs.readFileSync(path.join(__dirname, 'database', 'schema.sql'), 'utf8');

console.log('Reading server.js...');
const serverJs = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');

console.log('Reading routes/admin.js...');
const adminJs = fs.readFileSync(path.join(__dirname, 'routes', 'admin.js'), 'utf8');

console.log('Reading public/index.html...');
const indexHtml = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');

console.log('Reading public/admin.html...');
const adminHtml = fs.readFileSync(path.join(__dirname, 'public', 'admin.html'), 'utf8');

console.log('Reading public/student.html...');
const studentHtml = fs.readFileSync(path.join(__dirname, 'public', 'student.html'), 'utf8');

const docNodes = [];

// ------------------ COVER PAGE ------------------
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
                text: "PROJECT REPORT & DESIGN SPECIFICATION\n\n",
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

// ------------------ CERTIFICATE OF EVALUATION ------------------
const borderlessBorders = {
    top: { style: BorderStyle.NONE },
    bottom: { style: BorderStyle.NONE },
    left: { style: BorderStyle.NONE },
    right: { style: BorderStyle.NONE },
    insideHorizontal: { style: BorderStyle.NONE },
    insideVertical: { style: BorderStyle.NONE }
};

function sideBySideTable(leftParaArray, rightParaArray) {
    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: borderlessBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { left: 100, right: 100 },
                        children: leftParaArray
                    }),
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { left: 100, right: 100 },
                        children: rightParaArray
                    })
                ]
            })
        ]
    });
}

docNodes.push(
    h1("CERTIFICATE OF EVALUATION"),
    new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: borderlessBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, children: [p("COLLEGE NAME", { bold: true })] }),
                    new TableCell({ width: { size: 70, type: WidthType.PERCENTAGE }, children: [p(": 5119 PRIYADARSHINI ENGINEERING COLLEGE, VANIYAMBADI")] })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, children: [p("BRANCH & NAME", { bold: true })] }),
                    new TableCell({ width: { size: 70, type: WidthType.PERCENTAGE }, children: [p(": MCA, 4th SEMESTER")] })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, children: [p("SUBCODE & NAME", { bold: true })] }),
                    new TableCell({ width: { size: 70, type: WidthType.PERCENTAGE }, children: [p(": MC4411 PROJECT WORK")] })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, children: [p("MONTH & YEAR", { bold: true })] }),
                    new TableCell({ width: { size: 70, type: WidthType.PERCENTAGE }, children: [p(": JULY 2026")] })
                ]
            })
        ]
    }),
    p("\n"),
    new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: borderlessBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({ width: { size: 45, type: WidthType.PERCENTAGE }, children: [p("Name of the Student who have done the Project", { bold: true })] }),
                    new TableCell({ width: { size: 55, type: WidthType.PERCENTAGE }, children: [p(": MD SUHAIB V")] })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({ width: { size: 45, type: WidthType.PERCENTAGE }, children: [p("Registration Number", { bold: true })] }),
                    new TableCell({ width: { size: 55, type: WidthType.PERCENTAGE }, children: [p(": 511924622022")] })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({ width: { size: 45, type: WidthType.PERCENTAGE }, children: [p("Title of The Project", { bold: true })] }),
                    new TableCell({ width: { size: 55, type: WidthType.PERCENTAGE }, children: [p(": EXAM HALL SEATING ARRANGEMENT SYSTEM")] })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({ width: { size: 45, type: WidthType.PERCENTAGE }, children: [p("Name of Supervisor with Designation", { bold: true })] }),
                    new TableCell({ width: { size: 55, type: WidthType.PERCENTAGE }, children: [
                        p(": Mr.THIYAGARAJAN P, MCA., M.Phil.,\n  Assistant Professor / MCA,\n  Department of Computer Applications")
                    ] })
                ]
            })
        ]
    }),
    p("\n"),
    p("The report of the project work submitted of the fulfillment of Master of Computer Application of Anna University. Evaluated and confirmed to be reports of the work done by the above student."),
    p("\n\n"),
    sideBySideTable(
        [
            p("INTERNAL GUIDE", { bold: true }),
            p("\n\n"),
            p("Mr.THIYAGARAJAN P, MCA., M.Phil.", { bold: true }),
            p("Assistant Professor/ MCA,\nMaster of Computer Applications,\nPriyadarshini Engineering College,\nVaniyambadi-635 751.")
        ],
        [
            p("HEAD OF THE DEPARTMENT", { bold: true }),
            p("\n\n"),
            p("Dr.G.MANIKANDAN, M.Phil., Ph.D.", { bold: true }),
            p("Assistant Professor & HOD,\nMaster of Computer Applications,\nPriyadarshini Engineering College,\nVaniyambadi-635 751.")
        ]
    ),
    pageBreak()
);

// ------------------ BONAFIDE CERTIFICATE ------------------
docNodes.push(
    new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 120 },
        children: [
            new TextRun({ text: "ANNA UNIVERSITY, CHENNAI\n", font: font, size: 28, bold: true, color: navyColor }),
            new TextRun({ text: "PRIYADARSHINI ENGINEERING COLLEGE\n", font: font, size: 24, bold: true, color: darkColor }),
            new TextRun({ text: "VANIYAMBADI\n\n", font: font, size: 20, bold: true, color: lightColor })
        ]
    }),
    h1("BONAFIDE CERTIFICATE"),
    p("Certified that this Project Report titled “EXAM HALL SEATING ARRANGEMENT SYSTEM” is the bonafide work of Mr.MD SUHAIB V (Reg. No: 511924622022) who carried out the work under my supervision. Certified further, that to the best of my knowledge the work reported here in does not form part of any other thesis or dissertation on the basis of which a degree or award was conferred on an earlier occasion on this or any other candidate."),
    p("\n\n"),
    sideBySideTable(
        [
            p("SUPERVISOR", { bold: true }),
            p("\n\n"),
            p("Mr.THIYAGARAJAN P, MCA., M.Phil.", { bold: true }),
            p("Assistant Professor / MCA,\nMaster of Computer Applications,\nPriyadarshini Engineering College,\nVaniyambadi-635 751.")
        ],
        [
            p("HEAD OF THE DEPARTMENT", { bold: true }),
            p("\n\n"),
            p("Dr.G.MANIKANDAN, M.Phil., Ph.D.", { bold: true }),
            p("Head of the Department,\nMaster of Computer Applications,\nPriyadarshini Engineering College,\nVaniyambadi-635 751.")
        ]
    ),
    p("\n\n"),
    p("Submitted to the Project Viva-voce Examination held ______________ on at Priyadarshini Engineering College, Vaniyambadi-635 751."),
    p("\n\n"),
    sideBySideTable(
        [
            p("Internal Examiner", { bold: true }),
            p("\n\n\n__________________________")
        ],
        [
            p("External Examiner", { bold: true }),
            p("\n\n\n__________________________")
        ]
    ),
    pageBreak()
);

// ------------------ I. ABSTRACT (ENGLISH) ------------------
docNodes.push(
    h1("ABSTRACT"),
    p("The Exam Seating System is an automated web-based application designed to streamline the complex and labor-intensive task of planning and distributing seating arrangements for educational institutions, specifically tailored for Priyadarshini Engineering College (PEC). The system provides a centralized platform for administrators to manage student databases, course schedules, examination details, room allocations, notice board publications, and student support queries. By implementing a customized seat-allocation algorithm, the system optimizes room capacities, prevents student examination clashes, generates digital notices, and allows students to instantly search for their exam seating arrangements. Security is ensured using JSON Web Tokens (JWT) for dual-role access control (Administrator and Student). This project dramatically reduces the administrative overhead of exam seating organization, increases accuracy, and improves student convenience on exam days by eliminating physical crowding around paper charts."),
    pageBreak()
);

// ------------------ II. திட்ட சுருக்கம் (TAMIL ABSTRACT) ------------------
docNodes.push(
    h1("திட்ட சுருக்கம்", { font: tamilFont }),
    p("தேர்வு அறை இருக்கை ஏற்பாட்டு முறை இணையப் பயன்பாடு\n\nதேர்வு அறை இருக்கை ஏற்பாட்டு முறையானது, தேர்வு இருக்கை ஒதுக்கீடு செயல்முறையை நெறிப்படுத்தவும் நவீனப்படுத்தவும் வடிவமைக்கப்பட்ட ஒரு இணைய அடிப்படையிலான பயன்பாடாகும், மேலும் அதை அணுகக்கூடியதாகவும், திறமையாகவும், பாதுகாப்பாகவும் செய்கிறது. இந்த முறையானது கையேடு இருக்கை ஒதுக்கீடு செய்வதில் உள்ள தவறுகளை நீக்குதல், நேரத்தை மிச்சப்படுத்துதல் மற்றும் மாணவர்கள் மற்றும் தேர்வு நிர்வாகிகள் இருவருக்கும் ஒட்டுமொத்த தேர்வு அறை மேலாண்மை அனுபவத்தை மேம்படுத்துவதை நோக்கமாகக் கொண்டுள்ளது, தேர்வு அறை இருக்கை ஏற்பாட்டு முறையானது பாரம்பரிய கையேடு ஒதுக்கீட்டு முறைகளுடன் தொடர்புடைய சவால்களை எதிர்கொள்ளும் ஒரு அதிநவீன தீர்வாகும். தொழில்நுட்பத்தைப் பயன்படுத்துவதன் மூலம், பாதுகாப்பு மற்றும் ஒருமைப்பாட்டின் மிக உயர்ந்த தரத்தைப் பேணுகையில், இது நியாயமான, வெளிப்படையான மற்றும் திறமையான தேர்வு மேலாண்மை செயல்முறையை ஊக்குவிக்கிறது.", { font: tamilFont }),
    pageBreak()
);

// ------------------ ACKNOWLEDGMENT ------------------
docNodes.push(
    h1("ACKNOWLEDGMENT"),
    p("First and foremost I express my deep, heart-felt gratitude and reverence of my research supervisor and mentor Mr.THIYAGARAJAN P, Assistant Professor, Master of Computer Applications, Priyadarshini Engineering College, Vaniyambadi, for his guidance, advice, support, and encouragement during this research."),
    p("I sincerely thanks to Management of PRIYADARSHINI ENGINEERING COLLEGE and ANNA UNIVERSITY for given me an opportunity to make smarter in Computer Applications."),
    p("I extend my deep sense of gratitude and sincere thanks to Thiru. S. NITHIYANANDAM, Chairman, Thiru Mr.K.T.ANBAZHAGAN, Managing Trustee and Thiru. A. KESAVAN Correspondent of Priyadarshini Engineering College for given me an opportunity to be a student of this reputed college."),
    p("I warmly thanks to Dr. K. VIJAYARAJ, Principal of Priyadarshini Engineering College for provided the appropriate permission of this project."),
    p("I express my heartfelt thanks to the Head of the Department Prof. Mr.THIYAGARAJAN P for his support and encouragements. I also thank all faculty members, Department of Computer Application, Priyadharshini Engineering College, Chennai for their input, valuable discussions, and accessibility."),
    p("Finally, I bow to the ALMIGHTY for blessing me with good health and strength throughout the period of my research work."),
    new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 240, after: 120 },
        children: [
            new TextRun({
                text: "(MD SUHAIB V)",
                font: font,
                size: 26,
                bold: true,
                color: darkColor
            })
        ]
    }),
    pageBreak()
);

// ------------------ TABLE OF CONTENTS ------------------
docNodes.push(
    h1("TABLE OF CONTENTS"),
    tocTable(tocRows),
    pageBreak()
);

// ------------------ III. LIST OF FIGURES ------------------
docNodes.push(
    h1("LIST OF FIGURES"),
    p("The figures and diagrams embedded in this project report represent the technical workflow and database architecture:"),
    new Paragraph({
        spacing: { before: 120, after: 120 },
        children: [
            new TextRun({ text: "Figure 5.1: 3-Tier System Architecture Diagram .................................................................... 17\n", font: font, size: 22 }),
            new TextRun({ text: "Figure 5.2: Level 1 Data Flow Diagram (DFD) ........................................................................... 18\n", font: font, size: 22 }),
            new TextRun({ text: "Figure 5.3: Entity-Relationship (ER) Diagram ............................................................................. 20\n", font: font, size: 22 }),
            new TextRun({ text: "Figure 5.4.1: UML Use Case Diagram ....................................................................................... 22\n", font: font, size: 22 }),
            new TextRun({ text: "Figure 5.4.2: UML Class Diagram ............................................................................................. 23\n", font: font, size: 22 }),
            new TextRun({ text: "Figure 5.4.3: UML Activity Diagram ............................................................................................. 24\n", font: font, size: 22 }),
            new TextRun({ text: "Figure 5.4.4: UML Sequence Diagram ........................................................................................... 25", font: font, size: 22 })
        ]
    }),
    pageBreak()
);

// ------------------ IV. LIST OF TABLES ------------------
docNodes.push(
    h1("LIST OF TABLES"),
    p("The tables detailing structural schema metadata layouts and operational databases fields:"),
    new Paragraph({
        spacing: { before: 120, after: 120 },
        children: [
            new TextRun({ text: "Table 5.5.1: Users Table Schema Grid .................................................................................... 26\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.2: Rooms Table Schema Grid .................................................................................... 26\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.3: Students Table Schema Grid ................................................................................. 27\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.4: Exams Table Schema Grid .................................................................................... 27\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.5: Seat Assignments Table Schema Grid ..................................................................... 28\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.6: Notices Table Schema Grid .................................................................................... 28\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.7: Student Queries Table Schema Grid ......................................................................... 29", font: font, size: 22 })
        ]
    }),
    pageBreak()
);

// ------------------ CHAPTER 1 ------------------
docNodes.push(
    h1("CHAPTER - 1 INTRODUCTION"),
    h2("INTRODUCTION"),
    p("Welcome to Exam Hall Seating Arrangement System – Your Partner in efficient academic scheduling."),
    p("In today's fast-paced world, managing exam logistics in large institutions can feel overwhelming. With so many departments, courses, and classrooms, finding the right seating plan and avoiding overlaps is often the biggest challenge for administrators. That's where the Exam Hall Seating Arrangement System comes in — a platform designed to guide, automate, and support institutions at every stage of their examination coordination."),
    p("Our website serves as a one-stop destination for administrators looking to configure room allotments, upload student registers, schedule exam timetables, and publish secure seating coordinates. Whether you're a COE director seeking high efficiency or a student looking to quickly verify your exam hall seat without paper chart clutter, this web application delivers simple, tailored answers."),
    p("What sets us apart is our commitment to secure, role-based interfaces and instant searches. Using dynamic database queries and an automated seating scheduler, we help institutions calculate room capacities and display coordinates in real-time, eliminating chaos on exam days. Our goal is to empower administrators and students alike with transparent and responsive tools."),
    h2("1.1 Objectives of the Project:"),
    bullet("To provide a reliable platform for admins to configure and allocate seating arrangements: The primary objective is to offer secure database tools for managing halls, capacities, and courses."),
    bullet("To simplify the process of acquiring seating coordinates with detailed lists: The system delivers well-structured seating grids mapping student batches directly to available seats."),
    bullet("To offer personalized lookups based on register numbers: Students can login to query their exam dates, times, and exact room seat assignments instantly."),
    bullet("To create an easy-to-use CSV upload tool: Administrators can upload bulk student cohorts and timetables, reducing manual data entry overheads."),
    bullet("To promote efficiency by preventing seat conflicts: The seat generation algorithm checks department semesters and dates to ensure clash-free seating charts."),
    bullet("To ensure administrative control through a feedback/query system: Students can submit queries regarding conflicts, and admins can resolve them via the dashboard."),
    
    h2("1.2 ABOUT THE PROJECT"),
    p("The Exam Hall Seating Arrangement System is an innovative online portal designed to automate and simplify exam hall coordination. In educational institutions, distributing seating rosters is typically a manual process that demands significant administrative hours and is highly susceptible to human errors. Exceeding hall bounds or scheduling duplicate student coordinates are common bottlenecks."),
    p("This application resolves these challenges. Configured with a Node.js/Express backend and a MySQL database, the portal checks database capacities and maps students to physical desks in seconds. Secure role-based cookie gates isolate the Administrator and Student panels, preventing data tampering, while the student dashboard enables dynamic inquiries on individual seat coords. The notices system also publishes COE announcements, replacing physical notice board clutter."),
    pageBreak()
);

// ------------------ CHAPTER 2 ------------------
const tnrFont = "Times New Roman";
function pTnr(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.LEFT,
        spacing: { before: 80, after: 80, line: 280 }, // 1.15 line spacing
        children: [
            new TextRun({
                text: text,
                font: tnrFont,
                size: 26, // 13pt
                color: darkColor,
                bold: options.bold || false,
                italic: options.italic || false
            })
        ]
    });
}
function h1Tnr(text) {
    return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 140, after: 100 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: text,
                font: tnrFont,
                size: 32, // 16pt
                bold: true,
                color: navyColor
            })
        ]
    });
}
function h2Tnr(text) {
    return new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { before: 100, after: 60 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: text,
                font: tnrFont,
                size: 28, // 14pt
                bold: true,
                color: darkColor
            })
        ]
    });
}
function h3Tnr(text) {
    return new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { before: 80, after: 40 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: text,
                font: tnrFont,
                size: 26, // 13pt
                bold: true,
                color: darkColor
            })
        ]
    });
}

docNodes.push(
    h1Tnr("CHAPTER - 2 ORGANIZATION PROFILE"),
    h2Tnr("2.1 ABOUT THE ORGANIZATION"),
    
    h3Tnr("2.1.1 College Profile"),
    pTnr("Priyadarshini Engineering College (PEC), located in Vaniyambadi, Tirupattur District, Tamil Nadu, was established in the year 1995 by the Jai Barath Charitable Trust. The institution was founded with the noble objective of providing high-quality technical education to the rural masses and empowering students from underprivileged backgrounds. Approved by the All India Council for Technical Education (AICTE), New Delhi, and affiliated with Anna University, Chennai, the college offers a range of undergraduate and postgraduate programmes in engineering, technology, and management sciences."),
    
    h3Tnr("2.1.2 Vision and Mission"),
    pTnr("The vision of the institution is to inculcate high standards of discipline and deliver quality technical education to the students, making them globally competitive, innovative, and ethically strong. The mission is to provide an excellent learning environment with modern laboratories, state-of-the-art infrastructure, and dedicated faculty support. It aims to foster industry-institution interaction, research initiatives, and academic excellence among the student community."),
    
    h3Tnr("2.1.3 Department of Computer Applications (MCA)"),
    pTnr("The Department of Computer Applications (MCA) was established to nurture competent software professionals who can excel in the rapidly changing global IT sector. The department features advanced computer centers, high-speed campus-wide network infrastructure, and library resources. The curriculum covers database systems design, software engineering methodologies, web development frameworks, and network security."),
    pTnr("As the Exam Hall Seating Arrangement System is developed internally within the Department of Computer Applications, the college functions as the primary host organization. This project serves as a real-world software implementation directly contributing to the college's administrative infrastructure, automating classroom allocations, notice publications, and student timetables management for Anna University exam coordinators at PEC."),
    pageBreak()
);

// ------------------ CHAPTER 3 ------------------
docNodes.push(
    h1("CHAPTER - 3 SYSTEM ANALYSIS"),
    h2("3.1 EXISTING SYSTEM"),
    p("The existing system of exam seating relies on offline spreadsheets and paper charts compiled manually by administrative staffs. Staffs must check student rolls and available desk capacities across building blocks, leading to high administrative overhead and time consumption. Overlaps where students get duplicate seat assignments or exceed room limits are common issues. Furthermore, students must lookup seating grids on physical notice boards, causing physical crowding on exam days. Query resolutions also experience delays due to manual registries."),
    
    h2("3.2 PROPOSED SYSTEM"),
    p("The proposed Exam Seating System automates allocations through a web application. The seat generation engine checks available rooms and timetables to assign desks automatically. Students can look up schedules and seating coordinates instantly online. Admins manage allocations, perform CSV bulk imports, publish notices, and resolve queries from a centralized dashboard. Role security is handled by HttpOnly JWT cookies, and the architecture leverages connection pool query optimizations."),
    
    h2("3.3 METHODOLOGY"),
    p("The software development follows the Agile model. Sprints are executed iteratively to build features. In initial stages, requirements gathering defines database schemas. Iterative sprints then build server controllers, configure authentication middleware gates, establish dynamic diagrams, and perform functional testing sweeps. Weekly feedback from workable models guarantees adaptation to changing institutional requirements."),
    pageBreak()
);

// ------------------ CHAPTER 4 ------------------
docNodes.push(
    h1("CHAPTER - 4 SYSTEM CONFIGURATION"),
    h2("4.1 HARDWARE SPECIFICATION"),
    bullet("Processor : Intel Core i3 / i5 or Above"),
    bullet("Hard Drive : 256GB of free space"),
    bullet("RAM : Minimum 4GB"),
    
    h2("4.2 SOFTWARE SPECIFICATION"),
    bullet("Operating System : Windows 10/11"),
    bullet("Front-End Design : HTML5, CSS3 & JavaScript (ES6)"),
    bullet("Back-End Design : Node.js with Express.js framework"),
    bullet("Database : MySQL 8.0"),
    bullet("Tools Used : Visual Studio Code"),
    bullet("Web Server : Node.js Built-in Server"),
    
    h2("4.3 SOFTWARE DESCRIPTION"),
    h3("4.3.1 Node.js:"),
    p("Node.js is an open-source, cross-platform JavaScript runtime environment built on Google Chrome's V8 engine. It enables developers to execute JavaScript on the server side, allowing for unified web application development using a single programming language."),
    p("Key Features:", { bold: true }),
    bullet("Asynchronous and Event-Driven: All APIs of Node.js library are asynchronous, meaning a Node.js-based server never waits for an API to return data."),
    bullet("Single Threaded but Highly Scalable: Node.js uses a single-threaded model with event looping, allowing it to handle thousands of concurrent connections."),
    bullet("Extensive Package Registry (NPM): NPM houses millions of reusable packages, speeding up development."),
    p("Uses:", { bold: true }),
    bullet("Running the backend API server for seating arrangements logic."),
    bullet("Interacting with the MySQL database pools using connection streams."),
    bullet("Routing and middleware execution controllers."),
    p("Advantages:", { bold: true }),
    bullet("Fast execution speeds thanks to Chrome's V8 engine."),
    bullet("Single language stack (JavaScript) on both client and server side."),
    bullet("Huge library of modules available via npm."),

    h3("4.3.2 Express.js:"),
    p("Express.js is a minimal and flexible Node.js web application framework that provides a robust set of features for web and mobile applications. It simplifies the development of server-side routing, request handling, and RESTful APIs."),
    p("Key Features:", { bold: true }),
    bullet("Robust Routing: Defines simple and clean routes for administering exams, rooms, students, and seating queries."),
    bullet("Middleware Integration: Supports cookie parsing, request validation, and JSON token decoders."),
    bullet("High Performance: Keeps the backend light and fast without blocking operations."),
    p("Uses:", { bold: true }),
    bullet("Constructing secure API endpoints (like /api/auth/login, /api/admin/assignments, etc.)."),
    bullet("Managing HTTP request/response lifecycles."),
    bullet("Serving static dashboard pages."),
    p("Advantages:", { bold: true }),
    bullet("Highly flexible and modular structure."),
    bullet("Fast setup for REST API developments."),
    bullet("Wide support for third-party middleware packages."),

    h3("4.3.3 MySQL Database:"),
    p("MySQL is an open-source relational database management system (RDBMS) that uses Structured Query Language (SQL) for database operations. It is widely used to organize data into tables consisting of rows and columns with explicit relationships."),
    p("Key Features:", { bold: true }),
    bullet("Relational Schema Integrity: Connects tables (users, students, rooms, exams, seat_assignments) using foreign keys."),
    bullet("High Security: Supports user authentication, hashing integrations, and parameterized SQL queries."),
    bullet("Fast Queries: Uses indexes and connection pools to speed up seating coordination queries."),
    p("Uses:", { bold: true }),
    bullet("Storing student registration databases, classrooms, exam calendars, and notice logs."),
    bullet("Saving automatically generated seating assignment layouts."),
    bullet("Logging student support query tickets."),
    p("Advantages:", { bold: true }),
    bullet("Highly reliable, secure, and transactional (ACID compliant)."),
    bullet("Standard relational querying simplifies joins."),
    bullet("Integrated database connector tools (like phpMyAdmin or MySQL Workbench)."),

    h3("4.3.4 JavaScript (ES6+):"),
    p("JavaScript (JS) is a high-level, lightweight programming language that serves as a core technology of the web. In this project, it is used on both the client side (running in the browser) and the server side (via Node.js)."),
    p("Key Points:", { bold: true }),
    bullet("Asynchronous Programming: Uses Promises and Async/Await to query MySQL and fetch API results without freezing the user interface."),
    bullet("Dynamic DOM Manipulation: Updates the admin and student dashboards dynamically without full page reloads."),
    bullet("Event Handling: Handles clicks, form submissions, CSV uploads, and search queries instantly."),
    p("Uses:", { bold: true }),
    bullet("Client-side form submissions and AJAX requests."),
    bullet("Server-side controllers, token generation, and database pools."),
    p("Advantages:", { bold: true }),
    bullet("Cross-browser compatibility."),
    bullet("Seamless integration with HTML and CSS."),
    bullet("Eliminates the need to learn different languages for front and back ends."),

    h3("4.3.5 HTML5:"),
    p("HTML5 (HyperText Markup Language) is the standard markup language used to structure web content. It defines page components such as headings, input forms, navigation panels, data grids, and modals."),
    p("Key Points:", { bold: true }),
    bullet("Defines structure of web content – Uses tags to mark elements."),
    bullet("Platform independent – Runs in all web browsers."),
    bullet("Supports multimedia – Embeds images, audio, video, and animations."),
    bullet("Semantic elements – Improves readability and accessibility of code."),
    bullet("Hyperlinking – Allows navigation between pages using <a> tags."),
    bullet("Forms and inputs – Enables user input and data collection."),
    bullet("Foundation of web development – Works alongside CSS and JavaScript."),

    h3("4.3.6 CSS3:"),
    p("CSS3 (Cascading Style Sheets) is a stylesheet language used to style the visual presentation and layout of HTML elements. It controls responsive behavior, color schemes, cards, menus, and text alignments."),
    p("Key Points:", { bold: true }),
    bullet("Dark Mode Aesthetics: Styled with a premium dark theme to reduce eye strain and look modern."),
    bullet("Grid & Flexbox: Constructs auto-aligning grids for hall maps, student rosters, and menu columns."),
    bullet("Responsive Media Queries: Optimizes page layouts for mobile, tablet, and desktop views."),
    p("Uses:", { bold: true }),
    bullet("Designing the overall dark layout, login cards, and database table outlines."),
    bullet("Applying hover micro-animations and status badges (e.g., green for Pass/Resolved)."),
    p("Advantages:", { bold: true }),
    bullet("Clean separation of design styling from page structural tags."),
    bullet("Extremely lightweight styling loading speeds."),

    h3("4.3.7 npm (Node Package Manager):"),
    p("npm is the default package manager for the Node.js runtime environment. It allows developers to search, download, install, and manage third-party software library dependencies in their project workspace."),
    p("Key Features:", { bold: true }),
    bullet("Automated Dependency Management: Stores metadata of packages inside the package.json manifest file."),
    bullet("Security Auditing: Runs command checks to identify and fix vulnerability issues."),
    bullet("Vast Module Library: Grants instant access to security, parsing, and database helper tools."),
    p("Uses:", { bold: true }),
    bullet("Installing authentication packages like jsonwebtoken and bcryptjs."),
    bullet("Installing server configuration utilities like express and cookie-parser."),
    bullet("Executing local developer scripts like npm run dev."),
    p("Advantages:", { bold: true }),
    bullet("Saves months of development time by integrating mature library components."),
    bullet("Simple installation syntax (npm install)."),
    pageBreak()
);

// ------------------ CHAPTER 5 ------------------
docNodes.push(
    h1("CHAPTER - 5 SYSTEM DESIGN"),
    h2("5.1 SYSTEM ARCHITECTURE"),
    embedDiagram("architecture.png", "3-Tier System Architecture"),
    
    h2("5.2 DATA FLOW DIAGRAM"),
    embedDiagram("dfd.png", "DFD Level 1 Process Model"),
    
    h2("5.3 ER DIAGRAM"),
    embedDiagram("er.png", "Entity-Relationship Model"),
    
    h2("5.4 UML DIAGRAM"),
    p("The UML diagrams below detail user interaction use cases, structural classes, state activities, and sequence lifecycles inside the Exam Hall Seating arrangement system:"),
    
    h3("5.4.1 USE CASE DIAGRAM"),
    embedDiagram("usecase.png", "UML Use Case Diagram"),
    
    h3("5.4.2 CLASS DIAGRAM"),
    embedDiagram("class.png", "UML Class Diagram"),
    
    h3("5.4.3 ACTIVITY DIAGRAM"),
    embedDiagram("activity.png", "UML Activity Diagram"),
    
    h3("5.4.4 SEQUENCE DIAGRAM"),
    embedDiagram("sequence.png", "UML Sequence Diagram"),
    
    h2("5.5 DATABASE DESIGN"),
    h3("5.5.1 Users Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the user account"],
            ["2", "username", "varchar(50)", "UNIQUE, NOT NULL", "Unique username used for login authentication"],
            ["3", "password", "varchar(255)", "NOT NULL", "Encrypted password hash for security validation"],
            ["4", "email", "varchar(100)", "UNIQUE", "Email address of the registered user"],
            ["5", "role", "enum('admin','student')", "NOT NULL, DEFAULT 'student'", "Access role of the user (admin or student)"]
        ]
    ),
    
    h3("5.5.2 Rooms Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the room"],
            ["2", "room_name", "varchar(50)", "UNIQUE, NOT NULL", "Name or code representing the classroom/hall"],
            ["3", "capacity", "int(11)", "NOT NULL", "Maximum seating capacity of the room"],
            ["4", "floor", "int(11)", "NOT NULL", "Floor level where the classroom is located"],
            ["5", "building", "varchar(100)", "NOT NULL", "Building block name where the room is situated"]
        ]
    ),
    
    h3("5.5.3 Students Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the student record"],
            ["2", "register_number", "varchar(50)", "UNIQUE, NOT NULL", "University registration number of the student"],
            ["3", "name", "varchar(100)", "NOT NULL", "Full name of the student"],
            ["4", "department", "varchar(100)", "NOT NULL", "Academic department of the student"],
            ["5", "semester", "int(11)", "NOT NULL", "Current semester of study"]
        ]
    ),
    
    h3("5.5.4 Exams Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the exam schedule"],
            ["2", "subcode", "varchar(50)", "NOT NULL", "Subject code of the examination"],
            ["3", "subject", "varchar(150)", "NOT NULL", "Name or title of the subject"],
            ["4", "exam_date", "date", "NOT NULL", "Scheduled date of the examination"],
            ["5", "start_time", "time", "NOT NULL", "Start time of the exam session"],
            ["6", "end_time", "time", "NOT NULL", "End time of the exam session"],
            ["7", "department", "varchar(100)", "NOT NULL", "Department eligible for the exam"],
            ["8", "semester", "int(11)", "NOT NULL", "Target semester for the examination"]
        ]
    ),
    
    h3("5.5.5 Seat Assignments Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the seating allocation"],
            ["2", "student_id", "int(11)", "FOREIGN KEY → students(id)", "Reference to the assigned student record"],
            ["3", "exam_id", "int(11)", "FOREIGN KEY → exams(id)", "Reference to the scheduled examination"],
            ["4", "room_id", "int(11)", "FOREIGN KEY → rooms(id)", "Reference to the allocated exam hall"],
            ["5", "seat_number", "varchar(20)", "NOT NULL", "Specific seat coordinate or code assigned"]
        ]
    ),
    
    h3("5.5.6 Notices Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the notice record"],
            ["2", "title", "varchar(150)", "NOT NULL", "Title or heading of the notice announcement"],
            ["3", "message", "text", "NOT NULL", "Content body of the notice announcement"],
            ["4", "priority", "enum('important','normal')", "NOT NULL, DEFAULT 'normal'", "Priority rank of the published notice"],
            ["5", "created_at", "timestamp", "DEFAULT CURRENT_TIMESTAMP", "Timestamp when the notice was published"]
        ]
    ),
    
    h3("5.5.7 Student Queries Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the support query ticket"],
            ["2", "student_id", "int(11)", "FOREIGN KEY → students(id)", "Reference to the student submitting the query"],
            ["3", "query_text", "text", "NOT NULL", "Detailed text description of the student's concern"],
            ["4", "status", "enum('pending','resolved')", "NOT NULL, DEFAULT 'pending'", "Current resolution state of the query ticket"],
            ["5", "created_at", "timestamp", "DEFAULT CURRENT_TIMESTAMP", "Timestamp when the query ticket was created"]
        ]
    ),
    pageBreak()
);

// ------------------ CHAPTER 6 ------------------
docNodes.push(
    h1("CHAPTER - 6 PROJECT DESCRIPTION"),
    h2("6.1 PROBLEM DEFINITION"),
    p("Manual coordination of exam seat allocations faces significant administrative bottlenecks in colleges. Setting up charts using spreadsheets is extremely time-consuming and introduces risks of duplicate seat numbers or exceeding hall capacities. Students lack a searchable online interface to query their coordinates, resulting in physical crowding around paper listings on exam mornings. Student support queries about conflicts or seating mistakes also experience delays due to manual record checks."),
    
    h2("6.2 MODULE DESCRIPTION"),
    p("The website includes multiple integrated modules to manage administrative scheduling and student lookups:"),
    h3("Authentication Module:"),
    p("Authenticates administrators and students. Creates secure HttpOnly JSON Web Token (JWT) cookies, isolating dashboard controls."),
    h3("Seat Allocation Engine:"),
    p("Maps student cohorts to classrooms based on available seats and timetables, generating allocation coordinates without overlaps."),
    h3("Bulk Import Module:"),
    p("Allows admins to upload CSV spreadsheets containing student databases and exam calendars in seconds."),
    h3("Support Queries Module:"),
    p("Allows students to report seat arrangement issues, and enables admins to update ticket status via their dashboard."),
    h3("Notice Board Module:"),
    p("Dispatches announcements to student portal dashboards, ensuring real-time notification of schedule adjustments."),
    pageBreak()
);

// ------------------ CHAPTER 7 ------------------
docNodes.push(
    h1("CHAPTER - 7 SOFTWARE TESTING"),
    h2("7.1 INTRODUCTION"),
    p("Software testing is the process of verifying that an application functions correctly according to its technical specifications. It checks routing connectivity, validation constraints, secure cookie handshakes, and database transaction limits, ensuring the system handles real-world administrative loads."),
    
    h2("7.2 BLACK BOX TESTING"),
    p("Black Box testing verifies application behaviors from the user perspective without analyzing internal logic, ensuring form inputs and outputs yield expected results."),
    
    h2("7.3 WHITE BOX TESTING"),
    p("White Box testing analyzes source codes, branch paths, and execution routes to check routing logic and database query optimizations."),
    
    h2("7.4 SYSTEM TESTING"),
    p("System testing conducts end-to-end loops verifying authentication middleware gates, CSV imports, seat allocations, notices publishing, lookup queries, and logout."),
    
    h2("7.5 UNIT TESTING"),
    p("Unit testing evaluates individual validation utilities, encryption helpers, and route endpoints in complete isolation."),
    
    h2("7.6 INTEGRATION TESTING"),
    p("Integration testing validates correct communication between routers, cookies parsing middleware, and mysql connection pools."),
    
    h2("7.7 USER ACCEPTANCE TESTING"),
    p("UAT ensures administrators and students verify dashboard ease-of-use and the accuracy of seating coords."),
    
    h2("7.8 PERFORMANCE TESTING"),
    p("Performance testing checks query speeds and dashboard load times under high student concurrent requests."),
    
    h2("7.9 REGRESSION TESTING"),
    p("Regression testing ensures database modifications or new code versions do not disrupt existing seating schedules."),
    
    h2("7.10 SECURITY TESTING"),
    p("Security testing checks system resilience against SQL injection, cross-site scripting, and unauthorized JWT bypasses."),
    
    h2("7.11 COMPATIBILITY TESTING"),
    p("Compatibility testing checks page layouts and responsive alignments on Google Chrome, Firefox, Safari, and mobile views."),
    
    h2("7.12 ADAPTIVE MAINTENANCE"),
    p("Adaptive maintenance configures server variables for newer Node.js releases or different database hosting environments."),
    
    h2("7.13 PERFECTIVE MAINTENANCE"),
    p("Perfective maintenance refines query transaction speeds, database index configurations, and auto-allocation algorithms."),
    
    h2("7.14 PREVENTIVE MAINTENANCE"),
    p("Preventive maintenance updates package dependencies, runs audit commands, and cleans logs to protect against bottlenecks."),
    
    h2("7.15 MAINTENANCE ACTIVITIES"),
    p("Maintains server logs, maps error indexes, and performs periodic system diagnostic scans."),
    
    h2("7.16 FUNCTIONAL TEST"),
    p("The functional test suite below summarizes the main use cases tested and contains the detailed step-by-step test execution templates:")
);

const blackBorders = {
    top: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
    bottom: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
    left: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
    right: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
    insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "000000" }
};

// Tight paragraph helper for table cells
function cellPara(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.LEFT,
        spacing: { before: 40, after: 40 },
        children: [
            new TextRun({
                text: text || "",
                font: font,
                size: options.size || 18,
                color: darkColor,
                bold: options.bold || false,
                italic: options.italic || false
            })
        ]
    });
}

// 7.16.1 Functional Test Summary Table
docNodes.push(
    new Paragraph({
        spacing: { before: 180, after: 60 },
        keepWithNext: true,
        children: [
            new TextRun({
                text: "7.16.1 Functional Test Summary Table",
                font: font,
                size: 22,
                bold: true,
                color: navyColor
            })
        ]
    })
);

const summaryHeaderCells = [
    { text: "Use Case", width: 20 },
    { text: "Function Being Tested", width: 25 },
    { text: "Initial System State", width: 15 },
    { text: "Input", width: 20 },
    { text: "Expected Output", width: 20 }
].map(col => new TableCell({
    width: { size: col.width, type: WidthType.PERCENTAGE },
    shading: { fill: "E6E6E6" },
    margins: { top: 80, bottom: 80, left: 80, right: 80 },
    children: [
        new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 40, after: 40 },
            children: [
                new TextRun({
                    text: col.text,
                    font: font,
                    size: 18,
                    bold: true,
                    color: darkColor
                })
            ]
        })
    ]
}));

const summaryRows = [
    new TableRow({
        children: summaryHeaderCells,
        tableHeader: true
    })
];

const summaryData = [
    [
        "Admin Login",
        "Authenticate admin user credentials securely",
        "System is online, login page displayed",
        "Enter admin credentials and click Login",
        "Redirect to admin dashboard page, session HttpOnly cookies stored"
    ],
    [
        "Add Exam Room",
        "Insert new exam hall desk capacity bounds",
        "Admin dashboard active, room configuration tab selected",
        "Provide room name, floor, and total seating capacities, click Add",
        "Room stored in database, visible on rooms data grids"
    ],
    [
        "Bulk CSV Import",
        "Import student cohorts database via Excel spreadsheets",
        "Admin dashboard active, bulk import panel open",
        "Choose valid student roster CSV file and click Import",
        "Roster saved to MySQL, success count logs displayed on screen"
    ],
    [
        "Schedule Exam",
        "Register course examination schedules and dates",
        "Admin dashboard active, timetable scheduler selected",
        "Input subject code, date, start/end time, and semester, click Schedule",
        "Exam entry saved in database, synced with student lookup timetables"
    ],
    [
        "Seat Allocation Engine",
        "Auto-generate seating arrangement coordinates with capacity checks",
        "Exams timetables Scheduled, rooms and rosters defined",
        "Click on auto-assign seating arrangements button",
        "Coordinates assigned with zero student overlaps, stored in database"
    ],
    [
        "Student Public Lookup",
        "Instantly search seating assignments by registration number",
        "Portal landing page, search lookup text input active",
        "Type registration number and press Search query",
        "Display room coordinate, floor, building block, and seat code"
    ],
    [
        "Support Queries Ticket",
        "Report seating arrangements conflicts to admin panel",
        "Student portal dashboard, query feedback section open",
        "Write query description detailing issues, click Send",
        "Query ticket saved as pending, visible on admin feedback desk"
    ]
];

summaryData.forEach(row => {
    summaryRows.push(
        new TableRow({
            children: [
                new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, margins: { top: 60, bottom: 60, left: 80, right: 80 }, children: [cellPara(row[0])] }),
                new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, margins: { top: 60, bottom: 60, left: 80, right: 80 }, children: [cellPara(row[1])] }),
                new TableCell({ width: { size: 15, type: WidthType.PERCENTAGE }, margins: { top: 60, bottom: 60, left: 80, right: 80 }, children: [cellPara(row[2])] }),
                new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, margins: { top: 60, bottom: 60, left: 80, right: 80 }, children: [cellPara(row[3])] }),
                new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, margins: { top: 60, bottom: 60, left: 80, right: 80 }, children: [cellPara(row[4])] })
            ]
        })
    );
});

const summaryTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: blackBorders,
    rows: summaryRows
});

docNodes.push(summaryTable);
docNodes.push(new Paragraph({ spacing: { before: 180, after: 180 } }));

// Add the 32 functional test cases dynamically
testCases.forEach((tc, idx) => {
    const metaRows = [];
    let headerRow = null;
    const stepRows = [];
    
    tc.forEach((row, rIdx) => {
        if (row && row.length > 0) {
            if (rIdx < 8) {
                metaRows.push(row);
            } else if (rIdx === 9) {
                headerRow = row;
            } else if (rIdx > 9) {
                stepRows.push(row);
            }
        }
    });

    // Extract metadata fields safely
    let moduleName = "";
    let testCaseId = "";
    let testCaseDesc = "";
    let prerequisites = "";
    let testScenario = "";

    metaRows.forEach(row => {
        if (!row || row.length < 2) return;
        const key = row[0].toLowerCase();
        const val = row[1] || "";
        if (key.includes("module name")) {
            moduleName = val;
        } else if (key.includes("test case id")) {
            testCaseId = val;
        } else if (key.includes("description")) {
            testCaseDesc = val;
        } else if (key.includes("prereq") || key.includes("pre-condition")) {
            prerequisites = val;
        } else if (key.includes("scenario")) {
            testScenario = val;
        }
    });

    // Fill defaults
    if (!testCaseId) testCaseId = `PEC_TC_${idx + 1}`;
    if (!moduleName) moduleName = "System Module";
    if (!testCaseDesc) testCaseDesc = "Verify module system operation.";
    if (!prerequisites) prerequisites = "User has valid access privileges and the portal is running locally.";
    if (!testScenario) testScenario = "Verify correct system flow matching institutional business requirements.";

    // Heading for each test case
    docNodes.push(
        new Paragraph({
            spacing: { before: 240, after: 120 },
            keepWithNext: true,
            children: [
                new TextRun({
                    text: `7.16.${idx + 2} Test Case: ${testCaseId}`,
                    font: font,
                    size: 22,
                    bold: true,
                    color: navyColor
                })
            ]
        })
    );

    // Metadata Table (as shown in image 2)
    const testCaseMetaTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: blackBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        columnSpan: 2,
                        margins: { top: 80, bottom: 80, left: 100, right: 100 },
                        children: [cellPara("Project Name: Exam Hall Seating Arrangement System", { bold: true })]
                    })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({
                        columnSpan: 2,
                        shading: { fill: "E6E6E6" },
                        margins: { top: 80, bottom: 80, left: 100, right: 100 },
                        children: [cellPara("Test Case Template", { bold: true, alignment: AlignmentType.CENTER })]
                    })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara(`Test Case ID: ${testCaseId}`, { bold: true })]
                    }),
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara("Test Designed by: Md Suhaib V", { bold: true })]
                    })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara(`Test Priority (Low/Medium/High): ${testCaseId.includes("AUTH") || testCaseId.includes("CRIT") ? "High" : "Medium"}`, { bold: true })]
                    }),
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara("Test Designed date: 15-05-2026", { bold: true })]
                    })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara(`Module Name: ${moduleName}`, { bold: true })]
                    }),
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara("Test Executed by: Md Suhaib V", { bold: true })]
                    })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara(`Test Title: ${testCaseDesc}`, { bold: true })]
                    }),
                    new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara("Test Execution date: 13-06-2026", { bold: true })]
                    })
                ]
            }),
            new TableRow({
                children: [
                    new TableCell({
                        columnSpan: 2,
                        margins: { top: 60, bottom: 60, left: 100, right: 100 },
                        children: [cellPara(`Test Description: ${testScenario}`, { bold: true })]
                    })
                ]
            })
        ]
    });

    docNodes.push(testCaseMetaTable);
    docNodes.push(new Paragraph({ spacing: { before: 80, after: 80 } }));

    // Pre-conditions Box
    const preConditionsBox = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: blackBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        margins: { top: 80, bottom: 80, left: 100, right: 100 },
                        children: [cellPara(`Pre-conditions: ${prerequisites}`, { bold: true })]
                    })
                ]
            })
        ]
    });

    docNodes.push(preConditionsBox);
    docNodes.push(new Paragraph({ spacing: { before: 80, after: 80 } }));

    // Execution Steps Table
    const stepsHeaderCells = [
        { text: "Step", width: 8 },
        { text: "Test Steps", width: 25 },
        { text: "Test Data", width: 15 },
        { text: "Expected Result", width: 20 },
        { text: "Actual Result", width: 17 },
        { text: "Status (Pass/Fail)", width: 10 },
        { text: "Notes", width: 5 }
    ].map(col => new TableCell({
        width: { size: col.width, type: WidthType.PERCENTAGE },
        shading: { fill: "E6E6E6" },
        margins: { top: 80, bottom: 80, left: 80, right: 80 },
        children: [
            new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 40, after: 40 },
                children: [
                    new TextRun({
                        text: col.text,
                        font: font,
                        size: 18,
                        bold: true,
                        color: darkColor
                    })
                ]
            })
        ]
    }));

    const stepsRows = [
        new TableRow({
            children: stepsHeaderCells,
            tableHeader: true
        })
    ];

    let stepCounter = 1;
    stepRows.forEach(row => {
        if (!row[1] || row[1].trim() === "") return;
        const stepNum = stepCounter++;
        
        stepsRows.push(
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 8, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [new TextRun({ text: String(stepNum), font: font, size: 18, color: darkColor })]
                            })
                        ]
                    }),
                    new TableCell({
                        width: { size: 25, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(row[1])]
                    }),
                    new TableCell({
                        width: { size: 15, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(row[2] || "N/A")]
                    }),
                    new TableCell({
                        width: { size: 20, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(row[3])]
                    }),
                    new TableCell({
                        width: { size: 17, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(row[4] || "As expected")]
                    }),
                    new TableCell({
                        width: { size: 10, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [new TextRun({ text: row[5] || "Pass", font: font, size: 18, color: "008000", bold: true })] // Green text for Pass
                            })
                        ]
                    }),
                    new TableCell({
                        width: { size: 5, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(row[6] || "N/A")]
                    })
                ]
            })
        );
    });

    const stepsTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: blackBorders,
        rows: stepsRows
    });

    docNodes.push(stepsTable);
    docNodes.push(new Paragraph({ spacing: { before: 80, after: 80 } }));

    // Post-conditions text mapping based on module name
    let postConditionText = "The operation was completed successfully and the database state was updated.";
    if (moduleName.toLowerCase().includes("login") || moduleName.toLowerCase().includes("auth")) {
        postConditionText = "User is validated with database and successfully login to account. The account session details are logged in database.";
    } else if (moduleName.toLowerCase().includes("seat") || moduleName.toLowerCase().includes("assign")) {
        postConditionText = "Seating coordinates generated and saved in seat_assignments. Seats are visible to administrators and students.";
    } else if (moduleName.toLowerCase().includes("student")) {
        postConditionText = "Student record is created/updated/deleted in the database. Changes are updated in the admin panel.";
    } else if (moduleName.toLowerCase().includes("room")) {
        postConditionText = "Room record and capacity details are saved in the database. Allocation engine reflects updated bounds.";
    } else if (moduleName.toLowerCase().includes("exam")) {
        postConditionText = "Exam schedule details and dates are stored in exams table. Timetables are synced.";
    } else if (moduleName.toLowerCase().includes("notice")) {
        postConditionText = "Notice post is stored in notices table and successfully published to the student notification boards.";
    } else if (moduleName.toLowerCase().includes("quer")) {
        postConditionText = "Student conflict ticket status is resolved/updated in database. Result visible in student look-up panel.";
    }

    const postConditionsBox = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: blackBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        margins: { top: 80, bottom: 80, left: 100, right: 100 },
                        children: [
                            cellPara("Post-conditions:", { bold: true }),
                            cellPara(postConditionText)
                        ]
                    })
                ]
            })
        ]
    });

    docNodes.push(postConditionsBox);
    docNodes.push(new Paragraph({ spacing: { before: 180, after: 180 } }));
});

docNodes.push(pageBreak());

// ------------------ CHAPTER 8 ------------------
docNodes.push(
    h1("CHAPTER - 8 CONCLUSION"),
    h2("CONCLUSION"),
    p("The Exam Hall Seating Arrangement System successfully automates scheduling and seating coordination for educational institutions. The application replaces slow and error-prone manual spreadsheets with an efficient seat allocation engine. Node.js backend controllers and a relational MySQL database optimize room capacities and prevent clashes dynamically. Securing routes with HttpOnly JWT cookies preserves data privacy, and the student lookup dashboard eliminates crowding around physical bulletin boards, completing a modern, efficient, and reliable administrative utility."),
    pageBreak()
);

// ------------------ CHAPTER 9 ------------------
docNodes.push(
    h1("CHAPTER - 9 FURTHER ENHANCEMENT"),
    h2("FURTHER ENHANCEMENT"),
    p("The current implementation of the Exam Hall Seating Arrangement System provides a solid foundation for exam logistics. To expand its capabilities for institutional deployment, the following enhancement modules are proposed:"),
    
    p("1. Dynamic Cross-Department Seating Jumbling:", { bold: true }),
    p("Future releases can implement a smart scheduling jumbling algorithm that automatically interleaves student desk codes across alternate semesters or completely different departments (such as MCA alongside MBA or B.E. Mechanical). By placing candidates writing completely different exam papers side-by-side, visual cheating and collaboration inside the exam hall are naturally minimized."),
    
    p("2. Invigilator Duty Allocation and Scheduling Module:", { bold: true }),
    p("Integrating an automated invigilator scheduling module will help the Controller of Examinations (COE) allocate staff duties dynamically. The system will process faculty availability, prevent scheduling duty clashes, track maximum workload bounds per teacher, and generate automated PDF rosters."),
    
    p("3. Real-time Attendance sheets & Absentees Portal:", { bold: true }),
    p("A mobile-friendly dashboard can allow invigilators to record student attendance directly inside the exam hall. Real-time absentee entries can sync immediately with the central office database, allowing administrators to track overall campus attendance metrics and generate immediate exam-day tally registers."),
    
    p("4. Institutional SMS and Email Notifications Integration:", { bold: true }),
    p("Integrating institutional notification gateways will enable automated alerts. The system will dispatch customized text alerts containing the room name, floor, and exact desk coordinates directly to students and invigilators two hours before the examination, entirely removing the need to check physical notice boards."),
    
    p("5. Direct Integration with Anna University COE Portal APIs:", { bold: true }),
    p("Connecting the system database to university registration portals via secure APIs will allow direct synchronization of student nominal rolls, exam timetables, and candidate lists, removing the administrative overhead of importing CSV files manually."),
    pageBreak()
);

// ------------------ CHAPTER 10 ------------------
docNodes.push(
    h1("CHAPTER - 10 APPENDICIES"),
    h2("10.1 SAMPLE CODE"),
    
    h3("10.1.1 Database Schema (schema.sql):"),
    codeBlock(schemaSql),
    
    h3("10.1.2 Server Engine (server.js):"),
    codeBlock(serverJs),
    
    h3("10.1.3 Routing Handlers (routes/admin.js):"),
    codeBlock(adminJs),
    
    h3("10.1.4 Login Portal HTML (public/index.html):"),
    codeBlock(indexHtml),
    
    h3("10.1.5 Admin Panel HTML (public/admin.html):"),
    codeBlock(adminHtml),
    
    h3("10.1.6 Student Dashboard HTML (public/student.html):"),
    codeBlock(studentHtml),
    
    h2("10.2 SCREEN SHOTS"),
    p("The screen layout diagrams below illustrate the system interface pages:"),
    embedDiagram("system.png", "Overview of Dashboard Interface mock-ups"),
    pageBreak()
);

// ------------------ CHAPTER 11 ------------------
docNodes.push(
    h1("CHAPTER - 11 REFERENCES"),
    h2("11.1 WEB REFERENCE"),
    p("1. W3Schools HTML & CSS Guidelines. Available at: https://www.w3schools.com/ (Accessed: June 2026)."),
    p("2. Node.js & Express API routing manuals. Available at: https://nodejs.org/ and https://expressjs.com/ (Accessed: June 2026)."),
    p("3. MySQL Database connector guides. Available at: https://dev.mysql.com/doc/ (Accessed: June 2026)."),
    
    h2("11.2 BOOK REFERENCE"),
    p("1. Elmasri, R. and Navathe, S.B. (2016) Fundamentals of Database Systems. 7th Edition, Pearson Education, Boston."),
    p("2. Pressman, R.S. (2014) Software Engineering: A Practitioner's Approach. 8th Edition, McGraw-Hill, New York.")
);

// Assemble Document
const estDoc = new Document({
    sections: [
        {
            properties: {
                page: {
                    size: {
                        width: 11906, // A4
                        height: 16838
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

console.log('Writing to file: est.docx & EST DOCS.docx');
Packer.toBuffer(estDoc).then((buffer) => {
    fs.writeFileSync(path.join(__dirname, 'est.docx'), buffer);
    fs.writeFileSync(path.join(__dirname, 'EST DOCS.docx'), buffer);
    console.log('Success! Files saved as est.docx and EST DOCS.docx');
}).catch((err) => {
    console.error('Error writing documents:', err);
});
