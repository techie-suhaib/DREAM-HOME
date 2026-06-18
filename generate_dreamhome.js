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
        alignment: options.alignment || AlignmentType.JUSTIFIED,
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

// Helper to embed images
function embedDiagram(filename, title) {
    const imgPath = path.join(__dirname, 'diagrams', filename);
    if (!fs.existsSync(imgPath)) {
        console.error(`Missing diagram image at: ${imgPath}. Using fallback description.`);
        return p(`[Diagram: ${title} - Image file '${filename}' not found. Please place it in the 'diagrams' directory.]`, { bold: true, alignment: AlignmentType.CENTER });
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

// Helper to format paragraphs using Times New Roman 13pt
const tnrFont = "Times New Roman";
function pTnr(text, options = {}) {
    return new Paragraph({
        alignment: options.alignment || AlignmentType.JUSTIFIED,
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
                text: "DREAMHOME PROPERTY RENTAL AND MANAGEMENT SYSTEM\n\n\n\n",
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
                    new TableCell({ width: { size: 55, type: WidthType.PERCENTAGE }, children: [p(": DREAMHOME PROPERTY RENTAL AND MANAGEMENT SYSTEM")] })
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
            p("Mr.THIYAGARAJAN P ,MCA., M.Phil.", { bold: true }),
            p("Assistant Professor, Master of Computer Applications,\nPriyadarshini Engineering College, Vaniyabadi-635 751.")
        ],
        [
            p("HEAD OF THE DEPARTMENT", { bold: true }),
            p("\n\n"),
            p("Dr.MANIKANDAN.G M.Sc.,B.Ed. M.Phil.,Ph.D.,", { bold: true }),
            p("Associate Professor & HOD, Master of Computer Applications,\nPriyadarshini Engineering College, Vaniyambadi-635 751.")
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
    p("Certified that this Project Report titled “DREAMHOME PROPERTY RENTAL AND MANAGEMENT SYSTEM” is the bonafide work of Mr.MD SUHAIB V (Reg. No: 511924622022) who carried out the work under my supervision. Certified further, that to the best of my knowledge the work reported here in does not form part of any other thesis or dissertation on the basis of which a degree or award was conferred on an earlier occasion on this or any other candidate."),
    p("\n\n"),
    sideBySideTable(
        [
            p("SUPERVISOR", { bold: true }),
            p("\n\n"),
            p("Mr.THIYAGARAJAN P ,MCA.,M.Phil.", { bold: true }),
            p("Assistant Professor, Master of Computer Applications,\nPriyadarshini Engineering College, Vaniyabadi-635 751.")
        ],
        [
            p("HEAD OF THE DEPARTMENT", { bold: true }),
            p("\n\n"),
            p("Dr.MANIKANDAN.G M.Sc.,B.Ed. M.Phil.,Ph.D.,", { bold: true }),
            p("Associate Professor & HOD, Master of Computer Applications,\nPriyadarshini Engineering College, Vaniyambadi-635 751.")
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
    p("The DreamHome Property Rental and Management System is an automated web-based application designed to streamline the complex and labor-intensive task of managing real estate rentals, client portfolios, owner databases, staff allocations, property viewing comments, and lease registrations. Custom-built for the DreamHome Real Estate Agency, the portal provides a centralized interface for agency branch staff, managers, clients, and property owners. By implementing standard relational database configurations and an optimized property-matching filter engine, the system enables prospective tenants to search for rentals based on preferred cities, room counts, and monthly budgets, whilst allowing landlords to list properties and view scheduled tenant viewings. Staff records are managed securely, and JWT cookie-based role authentication is used to enforce authorization levels (Admin, Staff, Client, and Owner). This project dramatically reduces administrative overhead, increases booking accuracy, and provides premium digital management tools for the modern property rental industry."),
    pageBreak()
);

// ------------------ II. திட்ட சுருக்கம் (TAMIL ABSTRACT) ------------------
docNodes.push(
    h1("திட்ட சுருக்கம்", { font: tamilFont }),
    p("கனவு இல்ல சொத்து வாடகை மேலாண்மை முறை இணையப் பயன்பாடு\n\nகனவு இல்ல சொத்து வாடகை மேலாண்மை முறை என்பது வாடகை சொத்துக்கள், கிளைகள், பணியாளர்கள், சொத்து உரிமையாளர்கள் மற்றும் வாடிக்கையாளர்களின் விவரங்களை எளிதாக நிர்வகிக்க வடிவமைக்கப்பட்ட ஒரு இணைய அடிப்படையிலான பயன்பாடாகும். இந்த முறை கையேடு பதிவுகளை பராமரிப்பதில் உள்ள சிரமங்களை நீக்கி, சொத்து தேடல், வாடிக்கையாளர் பார்வை பதிவுகள் மற்றும் வாடகை ஒப்பந்தங்களை நெறிப்படுத்துகிறது. இதன் மூலம் வாடிக்கையாளர்கள் தங்களுக்கு தேவையான வீடுகளை எளிதில் கண்டறியவும், நிர்வாகிகள் கிளைகள் மற்றும் ஊழியர்களை திறமையாக கண்காணிக்கவும் முடியும். தொழில்நுட்பத்தைப் பயன்படுத்துவதன் மூலம், பாதுகாப்பு மற்றும் ஒருமைப்பாட்டின் மிக உயர்ந்த தரத்தைப் பேணுகையில், இது நியாயமான, வெளிப்படையான மற்றும் திறமையான சொத்து வாடகை மேலாண்மை செயல்முறையை ஊக்குவிக்கிறது.", { font: tamilFont }),
    pageBreak()
);

// ------------------ ACKNOWLEDGMENT ------------------
docNodes.push(
    h1("ACKNOWLEDGMENT"),
    p("First and foremost I express my deep, heart-felt gratitude and reverence of my research supervisor and mentor Mr.THIYAGARAJAN P, Assistant Professor, Master of Computer Applications, Priyadarshini Engineering College, Vaniyambadi, for his guidance, advice, support, and encouragement during this research."),
    p("I sincerely thanks to Management of PRIYADARSHINI ENGINEERING COLLEGE and ANNA UNIVERSITY for given me an opportunity to make smarter in Computer Applications."),
    p("I extend my deep sense of gratitude and sincere thanks to Thiru. S. NITHIYANANDAM, Chairman, Thiru Mr.K.T.ANBAZHAGAN, Managing Trustee and Thiru. A. KESAVAN Correspondent of Priyadarshini Engineering College for given me an opportunity to be a student of this reputed college."),
    p("I warmly thanks to Dr. K. VIJAYARAJ, Principal of Priyadarshini Engineering College for provided the appropriate permission of this project."),
    p("I express my heartfelt thanks to the Head of the Department Prof. Dr.MANIKANDAN.G for his support and encouragements. I also thank all faculty members, Department of Computer Application, Priyadharshini Engineering College, Chennai for their input, valuable discussions, and accessibility."),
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
    p("The figures and diagrams embedded in this project report represent the technical workflow and database architecture of the DreamHome system:"),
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
    p("The tables detailing structural schema metadata layouts and operational database fields of the DreamHome system:"),
    new Paragraph({
        spacing: { before: 120, after: 120 },
        children: [
            new TextRun({ text: "Table 5.5.1: Users Table Schema Grid .................................................................................... 26\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.2: Branch Table Schema Grid .................................................................................... 26\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.3: Staff Table Schema Grid ................................................................................. 27\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.4: PropertyForRent Table Schema Grid .................................................................................... 27\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.5: Client Table Schema Grid ..................................................................... 28\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.6: PrivateOwner Table Schema Grid .................................................................................... 28\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.7: Viewing Table Schema Grid ......................................................................... 29\n", font: font, size: 22 }),
            new TextRun({ text: "Table 5.5.8: Registration Table Schema Grid ......................................................................... 29", font: font, size: 22 })
        ]
    }),
    pageBreak()
);

// ------------------ CHAPTER 1 ------------------
docNodes.push(
    h1("CHAPTER - 1 INTRODUCTION"),
    h2("INTRODUCTION"),
    p("Welcome to DreamHome Property Rental and Management System – Your partner in modern real estate agency operations."),
    p("In the fast-moving property renting sector, maintaining clear and accurate schedules of available houses, landlord records, prospective clients, staff task logs, and viewing feedback is critical for the success of real estate branches. For large estate agencies with multiple branch locations, coordinating listings and clients manually often causes scheduling overlaps and communication gaps. The DreamHome Property Rental and Management System is designed to automate, secure, and streamline these business workflows."),
    p("Our web portal serves as a unified platform where admins, managers, and branch staff can list rental properties, log tenant viewing comments, manage owner details, and record lease agreements. Clients can also search listing files based on preferred dimensions, cities, and pricing, eliminating the need to visit physical offices or parse endless pamphlets."),
    p("Featuring high-security authentication gates via JSON Web Tokens (JWT) and connection-pool relational queries, our system matches tenants to listings instantly and handles CRUD operations smoothly. Our goal is to empower branches and clients alike with responsive, interactive tools."),
    h2("1.1 Objectives of the Project:"),
    bullet("To provide a centralized platform for managing property listings, branch locations, and staff assignments: Branch managers can monitor personnel work duties and database records from a secure control console."),
    bullet("To simplify rental searches for clients: Users can query the system database for houses by specifying the street, city, room counts, and rent limits."),
    bullet("To log viewing feedback and comments: The system stores scheduled viewing dates and records prospective tenant reviews directly in the database."),
    bullet("To support CSV spreadsheet loaders: Administrators can upload bulk staff rosters, branch logs, and property listing tables in seconds, avoiding manual data input."),
    bullet("To secure database operations and routes: Role-based middleware limits access, while hashed authentication keys protect private owner and landlord credentials."),
    bullet("To provide user support: A dedicated feedback system handles queries, allowing branch staff to quickly resolve client issues."),
    
    h2("1.2 ABOUT THE PROJECT"),
    p("The DreamHome Property Rental and Management System is an innovative online portal configured with a Node.js/Express backend and a MySQL database. In classic real estate practices, maintaining books for branches, staff salaries, landlords, properties, and client viewings demands massive administrative hours and is highly prone to data duplication or lost records."),
    p("This application resolves these bottlenecks by executing standardized relational schemas. Staff can log listings under specific branch numbers and assign staff supervisors. Clients can query listings instantly, write comments after visits, and complete registration logs. Using parameterized database transactions, the system protects against SQL injection, and the responsive CSS styling provides a premium dark theme suitable for desktops, tablets, and phones."),
    pageBreak()
);

// ------------------ CHAPTER 2 ------------------
docNodes.push(
    h1Tnr("CHAPTER - 2 ORGANIZATION PROFILE"),
    h2Tnr("2.1 ABOUT THE ORGANIZATION"),
    
    h3Tnr("2.1.1 College Profile"),
    pTnr("Priyadarshini Engineering College (PEC), located in Vaniyambadi, Tirupattur District, Tamil Nadu, was established in the year 1995 by the Jai Barath Charitable Trust. The institution was founded with the noble objective of providing high-quality technical education to the rural masses and empowering students from underprivileged backgrounds. Approved by the All India Council for Technical Education (AICTE), New Delhi, and affiliated with Anna University, Chennai, the college offers a range of undergraduate and postgraduate programmes in engineering, technology, and management sciences."),
    
    h3Tnr("2.1.2 Vision and Mission"),
    pTnr("The vision of the institution is to inculcate high standards of discipline and deliver quality technical education to the students, making them globally competitive, innovative, and ethically strong. The mission is to provide an excellent learning environment with modern laboratories, state-of-the-art infrastructure, and dedicated faculty support. It aims to foster industry-institution interaction, research initiatives, and academic excellence among the student community."),
    
    h3Tnr("2.1.3 Department of Computer Applications (MCA)"),
    pTnr("The Department of Computer Applications (MCA) was established to nurture competent software professionals who can excel in the rapidly changing global IT sector. The department features advanced computer centers, high-speed campus-wide network infrastructure, and library resources. The curriculum covers database systems design, software engineering methodologies, web development frameworks, and network security."),
    pTnr("As the DreamHome Property Rental and Management System is developed internally within the Department of Computer Applications, the college functions as the primary host organization. This project serves as a real-world software implementation directly contributing to the college's administrative portfolio, demonstrating standard relational database architectures, security middleware, and web-routing components for students at PEC."),
    pageBreak()
);

// ------------------ CHAPTER 3 ------------------
docNodes.push(
    h1("CHAPTER - 3 SYSTEM ANALYSIS"),
    h2("3.1 EXISTING SYSTEM"),
    p("The existing system of property rental management relies on offline ledger files, spreadsheet lists, and physical notice listings compiled manually by office secretaries at each branch. Branch staff must coordinate listings, verify owner availability, track tenant viewings, and log lease contract records by hand. This leads to high time consumption, poor coordinate sync, and frequent duplication of listings. Clients must visit physical offices to verify property statuses or call multiple branch lines, resulting in delays. Query tracking and viewing feedback logs also experience delays due to scattered manual registries."),
    
    h2("3.2 PROPOSED SYSTEM"),
    p("The proposed DreamHome System automates real estate rental coordination through a centralized web application. The rental match engine indexes properties, branches, staff, and owners, allowing users to query listings instantly online. Staff can manage properties, perform bulk imports, record lease agreements, and resolve client support queries from a unified control panel. Role security is handled by HttpOnly JWT cookies, and connection pool query structures optimize database execution times under concurrent loads."),
    
    h2("3.3 METHODOLOGY"),
    p("The software development follows the Agile model. Sprints are executed iteratively to build features. In initial stages, requirements gathering defines database schemas. Iterative sprints then build server controllers, configure authentication middleware gates, establish dynamic diagrams, and perform functional testing sweeps. Weekly feedback from workable models guarantees adaptation to changing client and branch requirements."),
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
    bullet("Database : MySQL 8.0 / TiDB Cloud Server"),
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
    bullet("Running the backend API server for rental matching logic."),
    bullet("Interacting with the MySQL database pools using connection streams."),
    bullet("Routing and middleware execution controllers."),
    
    h3("4.3.2 Express.js:"),
    p("Express.js is a minimal and flexible Node.js web application framework that provides a robust set of features for web and mobile applications. It simplifies the development of server-side routing, request handling, and RESTful APIs."),
    p("Key Features:", { bold: true }),
    bullet("Robust Routing: Defines simple and clean routes for administering branches, staff, owners, properties, and viewings."),
    bullet("Middleware Integration: Supports cookie parsing, request validation, and JSON token decoders."),
    bullet("High Performance: Keeps the backend light and fast without blocking operations."),
    p("Uses:", { bold: true }),
    bullet("Constructing secure API endpoints (like /api/auth/login, /api/admin/properties, etc.)."),
    bullet("Managing HTTP request/response lifecycles."),
    bullet("Serving static portal directories and pages."),

    h3("4.3.3 MySQL Database:"),
    p("MySQL is an open-source relational database management system (RDBMS) that uses Structured Query Language (SQL) for database operations. It is widely used to organize data into tables consisting of rows and columns with explicit relationships."),
    p("Key Features:", { bold: true }),
    bullet("Relational Schema Integrity: Connects tables (users, branch, staff, private_owner, property_for_rent, client, viewing, registration) using foreign keys."),
    bullet("High Security: Supports user authentication, hashing integrations, and parameterized SQL queries."),
    bullet("Fast Queries: Uses indexes and connection pools to speed up rental matching queries."),
    p("Uses:", { bold: true }),
    bullet("Storing listing directories, branch locations, staff payroll records, and client files."),
    bullet("Saving tenant viewing comments and rental contract records."),
    bullet("Logging branch support tickets."),

    h3("4.3.4 JavaScript (ES6+):"),
    p("JavaScript (JS) is a high-level, lightweight programming language that serves as a core technology of the web. In this project, it is used on both the client side (running in the browser) and the server side (via Node.js)."),
    p("Key Points:", { bold: true }),
    bullet("Asynchronous Programming: Uses Promises and Async/Await to query MySQL and fetch API results without freezing the user interface."),
    bullet("Dynamic DOM Manipulation: Updates the dashboard panels dynamically without full page reloads."),
    bullet("Event Handling: Handles clicks, form submissions, CSV uploads, and search queries instantly."),
    
    h3("4.3.5 HTML5:"),
    p("HTML5 (HyperText Markup Language) is the standard markup language used to structure web content. It defines page components such as headings, input forms, navigation panels, data grids, and modals."),
    
    h3("4.3.6 CSS3:"),
    p("CSS3 (Cascading Style Sheets) is a stylesheet language used to style the visual presentation and layout of HTML elements. It controls responsive behavior, color schemes, cards, menus, and text alignments."),
    p("Key Points:", { bold: true }),
    bullet("Dark Mode Aesthetics: Styled with a premium dark theme to reduce eye strain and look modern."),
    bullet("Grid & Flexbox: Constructs auto-aligning grids for property listings, staff rosters, and menu columns."),
    bullet("Responsive Media Queries: Optimizes page layouts for mobile, tablet, and desktop views."),

    h3("4.3.7 npm (Node Package Manager):"),
    p("npm is the default package manager for the Node.js runtime environment. It allows developers to search, download, install, and manage third-party software library dependencies in their project workspace."),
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
    p("The UML diagrams below detail user interaction use cases, structural classes, state activities, and sequence lifecycles inside the DreamHome property rental system:"),
    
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
            ["5", "role", "enum('admin','staff','client','owner')", "NOT NULL, DEFAULT 'client'", "Access role of the user (admin, staff, client, or owner)"]
        ]
    ),
    
    h3("5.5.2 Branch Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "branchNo", "varchar(10)", "PRIMARY KEY", "Unique identifier for the agency branch"],
            ["2", "street", "varchar(100)", "NOT NULL", "Street address of the branch office"],
            ["3", "city", "varchar(50)", "NOT NULL", "City location of the branch office"],
            ["4", "postcode", "varchar(15)", "NOT NULL", "Postal code of the branch location"]
        ]
    ),
    
    h3("5.5.3 Staff Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "staffNo", "varchar(10)", "PRIMARY KEY", "Unique identifier for the staff member"],
            ["2", "fName", "varchar(50)", "NOT NULL", "First name of the staff member"],
            ["3", "lName", "varchar(50)", "NOT NULL", "Last name of the staff member"],
            ["4", "position", "varchar(50)", "NOT NULL", "Job title/role of the staff member (e.g. Manager)"],
            ["5", "sex", "char(1)", "CHECK (sex IN ('M','F'))", "Gender of the staff member"],
            ["6", "DOB", "date", "NOT NULL", "Date of birth of the staff member"],
            ["7", "salary", "decimal(10,2)", "NOT NULL", "Monthly salary of the staff member"],
            ["8", "branchNo", "varchar(10)", "FOREIGN KEY → branch(branchNo)", "Branch where the staff member is assigned"]
        ]
    ),
    
    h3("5.5.4 PropertyForRent Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "propertyNo", "varchar(10)", "PRIMARY KEY", "Unique identifier for the rental property"],
            ["2", "street", "varchar(100)", "NOT NULL", "Street address of the property"],
            ["3", "city", "varchar(50)", "NOT NULL", "City location of the property"],
            ["4", "postcode", "varchar(15)", "NOT NULL", "Postal code of the property"],
            ["5", "type", "varchar(20)", "NOT NULL", "Property type (e.g., Flat, House)"],
            ["6", "rooms", "int(11)", "NOT NULL", "Number of rooms in the property"],
            ["7", "rent", "decimal(10,2)", "NOT NULL", "Monthly rent amount"],
            ["8", "ownerNo", "varchar(10)", "FOREIGN KEY → private_owner(ownerNo)", "Owner of the property"],
            ["9", "staffNo", "varchar(10)", "FOREIGN KEY → staff(staffNo)", "Staff member supervising the listing"],
            ["10", "branchNo", "varchar(10)", "FOREIGN KEY → branch(branchNo)", "Branch managing the listing"]
        ]
    ),
    
    h3("5.5.5 Client Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "clientNo", "varchar(10)", "PRIMARY KEY", "Unique identifier for the client"],
            ["2", "fName", "varchar(50)", "NOT NULL", "First name of the client"],
            ["3", "lName", "varchar(50)", "NOT NULL", "Last name of the client"],
            ["4", "telNo", "varchar(15)", "NOT NULL", "Telephone contact number"],
            ["5", "prefType", "varchar(20)", "DEFAULT NULL", "Preferred property type"],
            ["6", "maxRent", "decimal(10,2)", "DEFAULT NULL", "Maximum budget for rent"]
        ]
    ),
    
    h3("5.5.6 PrivateOwner Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "ownerNo", "varchar(10)", "PRIMARY KEY", "Unique identifier for the owner"],
            ["2", "fName", "varchar(50)", "NOT NULL", "First name of the owner"],
            ["3", "lName", "varchar(50)", "NOT NULL", "Last name of the owner"],
            ["4", "address", "varchar(200)", "NOT NULL", "Physical address of the owner"],
            ["5", "telNo", "varchar(15)", "NOT NULL", "Telephone contact number"],
            ["6", "email", "varchar(100)", "UNIQUE", "Email address of the owner"]
        ]
    ),
    
    h3("5.5.7 Viewing Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the viewing log"],
            ["2", "clientNo", "varchar(10)", "FOREIGN KEY → client(clientNo)", "Reference to the client visiting"],
            ["3", "propertyNo", "varchar(10)", "FOREIGN KEY → property_for_rent(propertyNo)", "Reference to the property visited"],
            ["4", "viewDate", "date", "NOT NULL", "Date of the scheduled viewing"],
            ["5", "comment", "text", "DEFAULT NULL", "Feedback comments submitted by the client"]
        ]
    ),

    h3("5.5.8 Registration Table"),
    schemaTable(
        ["S.No", "fieldname", "Datatype", "key constraints", "Description"],
        [
            ["1", "id", "int(11)", "PRIMARY KEY, AUTO_INCREMENT", "Unique identifier for the registration"],
            ["2", "clientNo", "varchar(10)", "FOREIGN KEY → client(clientNo)", "Reference to the registered client"],
            ["3", "branchNo", "varchar(10)", "FOREIGN KEY → branch(branchNo)", "Branch where the client registered"],
            ["4", "staffNo", "varchar(10)", "FOREIGN KEY → staff(staffNo)", "Staff member who registered the client"],
            ["5", "dateJoined", "date", "NOT NULL", "Date when the client registered"]
        ]
    ),
    pageBreak()
);

// ------------------ CHAPTER 6 ------------------
docNodes.push(
    h1("CHAPTER - 6 PROJECT DESCRIPTION"),
    h2("6.1 PROBLEM DEFINITION"),
    p("Manual coordination of real estate listings, branches, and client visitations faces massive administration bottlenecking. Renting agencies struggle with offline files, resulting in duplicate properties, errors in staff supervisor records, and lost viewing comments. Clients have to make office visits to find vacant flats or coordinate dates, which is highly inefficient. Furthermore, collecting feedback and tracking staff workloads across multiple branches lacks a centralized portal, causing miscommunication and delays."),
    
    h2("6.2 MODULE DESCRIPTION"),
    p("The website includes multiple integrated modules to manage administrative scheduling and client lookups:"),
    h3("Authentication Module:"),
    p("Authenticates administrators, staff, clients, and owners. Creates secure HttpOnly JSON Web Token (JWT) cookies, isolating dashboard controls."),
    h3("Branch & Staff Manager:"),
    p("Enables administrators to add branch offices, log staff transfers, adjust salaries, and track supervisors assigned to properties."),
    h3("Property Listing Portal:"),
    p("Allows staff and private owners to register rental listings, upload pricing detail cards, and assign staff coordinators."),
    h3("Client Registration & Matches:"),
    p("Enables clients to submit profiles, register preferences, and search the database for matching homes in real-time."),
    h3("Viewing & Feedback logger:"),
    p("Enables clients to schedule viewing appointments and log visit reviews, allowing landlords to see tenant feedback."),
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
    p("System testing conducts end-to-end loops verifying authentication middleware gates, CSV imports, property registrations, viewings publishing, search matches, and logout."),
    
    h2("7.5 UNIT TESTING"),
    p("Unit testing evaluates individual validation utilities, encryption helpers, and route endpoints in complete isolation."),
    
    h2("7.6 INTEGRATION TESTING"),
    p("Integration testing validates correct communication between routers, cookies parsing middleware, and mysql connection pools."),
    
    h2("7.7 USER ACCEPTANCE TESTING"),
    p("UAT ensures administrators, staff, and clients verify dashboard ease-of-use and the accuracy of property search results."),
    
    h2("7.8 PERFORMANCE TESTING"),
    p("Performance testing checks query speeds and dashboard load times under high client concurrent requests."),
    
    h2("7.9 REGRESSION TESTING"),
    p("Regression testing ensures database modifications or new code versions do not disrupt existing listings or viewing contracts."),
    
    h2("7.10 SECURITY TESTING"),
    p("Security testing checks system resilience against SQL injection, cross-site scripting, and unauthorized JWT bypasses."),
    
    h2("7.11 COMPATIBILITY TESTING"),
    p("Compatibility testing checks page layouts and responsive alignments on Google Chrome, Firefox, Safari, and mobile views."),
    
    h2("7.12 ADAPTIVE MAINTENANCE"),
    p("Adaptive maintenance configures server variables for newer Node.js releases or different database hosting environments."),
    
    h2("7.13 PERFECTIVE MAINTENANCE"),
    p("Perfective maintenance refines query transaction speeds, database index configurations, and auto-matching filters."),
    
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
        "Staff Login",
        "Authenticate agency staff credentials securely",
        "System is online, login page displayed",
        "Enter staff username and password, click Login",
        "Redirect to staff dashboard, session HttpOnly JWT cookies stored"
    ],
    [
        "Add Branch Office",
        "Insert new agency branch address records",
        "Admin logged in, branch management page active",
        "Enter branch number, street, city, postcode, click Save",
        "Branch stored in database, visible on branch list tables"
    ],
    [
        "Add Staff Member",
        "Add new staff profile under branch",
        "Admin logged in, staff registry page active",
        "Provide staff details, position, salary, branch, click Add",
        "Staff saved to database, mapped under the specific branch"
    ],
    [
        "Register Property",
        "Register property details and monthly rent limits",
        "Staff logged in, property registration page active",
        "Enter property details, select owner, supervisor, rent, click Register",
        "Listing saved in PropertyForRent table, synced with portal index"
    ],
    [
        "Schedule Viewing",
        "Log customer viewing appointment dates",
        "Client logged in, property listing details active",
        "Select viewing date and click Request Viewing",
        "Appointment scheduled, showing on staff and client calendars"
    ],
    [
        "Search Property",
        "Filter listings by city, rooms, and budget caps",
        "Portal search landing page active",
        "Input city 'London', rooms '3', max rent '1500', click Search",
        "Filter listings matching criteria instantly displayed on screen"
    ],
    [
        "Submit Viewing Comment",
        "Log client visit comments and reviews",
        "Client dashboard active, past viewings list selected",
        "Write property feedback review, click Submit",
        "Review text saved to database, visible in owner dashboard list"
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

// 32 Detailed Functional Test Cases for DreamHome
const dhTestCases = [
    { id: "DH_TC_01", module: "Authentication", desc: "Admin Login Validation", scenario: "Verify that administrators can log in using correct credentials.", steps: [["Navigate to login page", "None", "Login page is displayed"], ["Enter correct admin credentials and click login", "Username: admin, Password: admin123", "User session is validated and redirected to admin dashboard"]] },
    { id: "DH_TC_02", module: "Authentication", desc: "Staff Login Validation", scenario: "Verify that staff members can log in using correct credentials.", steps: [["Navigate to login page", "None", "Login page is displayed"], ["Enter staff credentials and click login", "Username: staff01, Password: staff123", "User session is validated and redirected to staff dashboard"]] },
    { id: "DH_TC_03", module: "Authentication", desc: "Client Login Validation", scenario: "Verify that registered clients can log in to search properties.", steps: [["Navigate to login page", "None", "Login page is displayed"], ["Enter client credentials and click login", "Username: client01, Password: client123", "User session validated, client dashboard shown"]] },
    { id: "DH_TC_04", module: "Authentication", desc: "Logout Session Clearance", scenario: "Verify that logging out clears JWT session cookies.", steps: [["Click on Logout button", "None", "JWT token is cleared, redirected to index page"]] },
    { id: "DH_TC_05", module: "Branch Management", desc: "Create New Branch", scenario: "Verify that administrators can register a new agency branch.", steps: [["Select Branch tab and click Add New", "None", "Branch input form is opened"], ["Fill in branch credentials and click save", "No: B006, Street: 10 High St, City: London, Post: EC1A", "Branch data saved in database, table list updated"]] },
    { id: "DH_TC_06", module: "Branch Management", desc: "Update Branch Address Details", scenario: "Verify updating branch location details.", steps: [["Click Edit on B006 branch", "None", "Edit form opened with pre-filled details"], ["Modify city postcode details and click update", "Postcode: EC1A 2DD", "Branch table updated in database successfully"]] },
    { id: "DH_TC_07", module: "Branch Management", desc: "Delete Branch Office Record", scenario: "Verify deleting a branch office log.", steps: [["Click Delete on branch B006", "None", "Delete confirmation modal is displayed"], ["Confirm delete operation", "None", "Branch removed from database lists"]] },
    { id: "DH_TC_08", module: "Staff Management", desc: "Add New Staff Member", scenario: "Verify adding a staff record under a branch.", steps: [["Click Add Staff in Staff panel", "None", "Staff input fields displayed"], ["Fill in staff details, position, salary, branch B001, click Save", "No: SG14, Name: John Doe, Position: Manager, Salary: 30000", "Staff registered in database, showing on rosters"]] },
    { id: "DH_TC_09", module: "Staff Management", desc: "Update Staff Position and Salary", scenario: "Verify updating staff positions and salaries.", steps: [["Click Edit on staff member SG14", "None", "Edit form displayed"], ["Modify salary and position, click Save", "Position: Senior Manager, Salary: 38000", "Roster showing updated salary and position fields"]] },
    { id: "DH_TC_10", module: "Staff Management", desc: "Delete Staff Record", scenario: "Verify deleting a staff record from the roster.", steps: [["Click Delete on staff SG14", "None", "Confirmation prompt is displayed"], ["Confirm deletion", "None", "Staff profile deleted from database"]] },
    { id: "DH_TC_11", module: "Owner Management", desc: "Register Private Owner", scenario: "Verify registering property landlords.", steps: [["Click Register Owner in landlord desk", "None", "Landlord detail fields displayed"], ["Fill in owner details and click Register", "No: CO46, Name: Alice Brown, Tel: 555-1234, Email: alice@b.com", "PrivateOwner database record inserted successfully"]] },
    { id: "DH_TC_12", module: "Property Listing", desc: "Add Rental Property", scenario: "Verify that staff can register a rental property.", steps: [["Click Add Property in property panel", "None", "Rental input form is displayed"], ["Provide property addresses, type, rent limits, owner CO46, supervisor SG14, branch B001, click Save", "No: PG4, Street: 6 Lawrence St, City: Glasgow, Type: Flat, Rooms: 3, Rent: 800", "Listing saved in PropertyForRent table, synced on portal"]] },
    { id: "DH_TC_13", module: "Property Listing", desc: "Update Property Rent Listing", scenario: "Verify updating property rent rates.", steps: [["Click Edit on property listing PG4", "None", "Modify rent field displayed"], ["Modify monthly rent cost, click Save", "Rent: 850.00", "Property table updated with new monthly rent bounds"]] },
    { id: "DH_TC_14", module: "Property Listing", desc: "Delete Property Listing", scenario: "Verify deleting a rental listing.", steps: [["Click Delete on property listing PG4", "None", "Delete confirmation prompt displayed"], ["Confirm deletion", "None", "Property listing removed from active database lists"]] },
    { id: "DH_TC_15", module: "Client Management", desc: "Register Client", scenario: "Verify registering a prospective tenant.", steps: [["Click Client Registration form", "None", "Registration form displayed"], ["Provide client name, phone, preferences, budget, click Save", "No: CR76, Name: Carol White, Tel: 555-4321, Pref: House, MaxRent: 1200", "Client record logged in database, registered under branch"]] },
    { id: "DH_TC_16", module: "Client Management", desc: "Update Client Budget Preference", scenario: "Verify updating client maximum budget.", steps: [["Click Edit on client CR76 profile", "None", "Preferences editor opened"], ["Increase maximum budget constraint and click Save", "MaxRent: 1500.00", "Client preferences table updated successfully"]] },
    { id: "DH_TC_17", module: "Viewing logs", desc: "Schedule Property Viewing", scenario: "Verify booking a property visit date.", steps: [["Click Book Viewing on listing PG4", "None", "Viewing schedule date selector displayed"], ["Select visitation date, click Book", "Date: 2026-07-20", "Viewing scheduled, linked to client CR76 and property PG4"]] },
    { id: "DH_TC_18", module: "Viewing logs", desc: "Submit Viewing Comments", scenario: "Verify client feedback review logging.", steps: [["Open past viewings, click Add Review", "None", "Feedback review comments box opened"], ["Type comments review and click Submit", "Comment: 'Excellent flat, rooms are spacious.'", "Comments saved in viewing table, visible to landlord"]] },
    { id: "DH_TC_19", module: "Lease Registration", desc: "Record Lease Agreement", scenario: "Verify recording a client lease agreement.", steps: [["Click Add Lease in lease desk", "None", "Lease agreement form displayed"], ["Select client, property, enter start/end dates, monthly rent payments, click Save", "Client: CR76, Property: PG4, Start: 2026-08-01, End: 2027-08-01, Rent: 850", "Lease agreement saved, property status marked as Rented"]] },
    { id: "DH_TC_20", module: "Search Matching", desc: "Search Property Listings", scenario: "Verify searching listings by filter.", steps: [["Navigate to Search panel, fill details", "City: Glasgow, Type: Flat, MaxRent: 900", "Filter properties matching 'Glasgow', 'Flat', rent <= 900"], ["Click Search", "None", "Matching results grid displayed, PG4 listed"]] },
    { id: "DH_TC_21", module: "Search Matching", desc: "Search Client Requirements", scenario: "Verify finding matching clients for a listing.", steps: [["Navigate to Client Match panel, select property PG4", "Glasgow, Rent: 850", "Query clients listing preferences matching Glasgow, budget >= 850"], ["Click Find Matches", "None", "Roster of matching clients displayed, CR76 listed"]] },
    { id: "DH_TC_22", module: "Dashboard Stats", desc: "Dashboard Stats Lookup", scenario: "Verify admin summary statistics.", steps: [["Open admin dashboard console", "None", "Admin dashboard loaded"], ["Verify statistics display panel", "None", "Total counts of branches, staff, listings, clients displayed"]] },
    { id: "DH_TC_23", module: "Bulk Operations", desc: "Bulk CSV Staff Import", scenario: "Verify bulk loading staff data via CSV.", steps: [["Open Staff CSV importer tool", "None", "File selector displayed"], ["Upload staff_list.csv and click Import", "File containing 5 staff records", "Staff imported to MySQL, success log counters displayed"]] },
    { id: "DH_TC_24", module: "Bulk Operations", desc: "Bulk CSV Property Import", scenario: "Verify bulk loading property data via CSV.", steps: [["Open Property CSV importer tool", "None", "File selector displayed"], ["Upload property_list.csv and click Import", "File containing 10 listings", "Properties saved to MySQL database successfully"]] },
    { id: "DH_TC_25", module: "Security Check", desc: "SQL Injection Prevention", scenario: "Verify that SQL queries are secure against injection.", steps: [["Input SQL injection string in property search box", "City: Glasgow' OR '1'='1", "Search query parameters executed safely"], ["Click Search", "None", "No syntax errors, returns empty or exact matches, SQL safe"]] },
    { id: "DH_TC_26", module: "Security Check", desc: "XSS Prevention in Comments", scenario: "Verify filtering script injections in reviews.", steps: [["Type HTML script in client feedback reviews", "<script>alert('XSS')</script>", "Comment input fields text validated"], ["Click Submit review", "None", "Tags parsed safely, scripts deactivated on render"]] },
    { id: "DH_TC_27", module: "Security Check", desc: "JWT Route Access Guard", scenario: "Verify unauthorized URL bypass prevention.", steps: [["Paste direct staff dashboard URL on guest browser", "URL: /admin.html", "Auth middleware intercepts request"], ["Navigate to URL", "None", "Access denied, redirected to login page"]] },
    { id: "DH_TC_28", module: "Support query", desc: "Submit Support Ticket", scenario: "Verify logging client queries.", steps: [["Open Support section, type query description", "Query: 'Trouble scheduling viewing for PG4'", "Query fields validated"], ["Click Submit Query", "None", "Ticket logged as pending, visible on admin desk"]] },
    { id: "DH_TC_29", module: "Support query", desc: "Resolve Support Ticket", scenario: "Verify resolving active tickets.", steps: [["Open admin feedback desk, click Resolve on ticket", "None", "Ticket detail resolution box opened"], ["Update status and click Save", "Status: Resolved", "Ticket marked as resolved, result visible to client"]] },
    { id: "DH_TC_30", module: "Notice board", desc: "Update System Notices", scenario: "Verify publishing news announcements.", steps: [["Click Create Notice in notice control", "None", "Notice entry panel active"], ["Write announcements notice details and click dispatch", "Title: Maintenance, Msg: System update at 10PM", "Announcements published, synced to client feeds"]] },
    { id: "DH_TC_31", module: "Lease Registration", desc: "Lease Date Validation", scenario: "Verify invalid date checks.", steps: [["Input lease agreement with end date before start date", "Start: 2026-08-01, End: 2026-07-01", "Lease date ranges validated"], ["Click Save lease record", "None", "Validation error message: 'End date must be after start date'"]] },
    { id: "DH_TC_32", module: "Interface Layout", desc: "Responsive Design Layout Check", scenario: "Verify responsive alignments on mobile viewports.", steps: [["Open portal dashboard using mobile viewport width", "Width: 375px", "Responsive media query active"], ["Verify sidebar column layout", "None", "Sidebar collapses into top hamburger menu, layout fits"]] }
];

dhTestCases.forEach((tc, idx) => {
    const stepsRows = [
        new TableRow({
            children: [
                { text: "Step", width: 8 },
                { text: "Test Steps", width: 42 },
                { text: "Test Data", width: 25 },
                { text: "Expected Output", width: 25 }
            ].map(col => new TableCell({
                width: { size: col.width, type: WidthType.PERCENTAGE },
                shading: { fill: "E6E6E6" },
                margins: { top: 80, bottom: 80, left: 80, right: 80 },
                children: [
                    new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 40, after: 40 },
                        children: [
                            new TextRun({ text: col.text, font: font, size: 18, bold: true, color: darkColor })
                        ]
                    })
                ]
            })),
            tableHeader: true
        })
    ];

    tc.steps.forEach((step, sIdx) => {
        stepsRows.push(
            new TableRow({
                children: [
                    new TableCell({
                        width: { size: 8, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [
                            new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [new TextRun({ text: String(sIdx + 1), font: font, size: 18, color: darkColor })]
                            })
                        ]
                    }),
                    new TableCell({
                        width: { size: 42, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(step[0])]
                    }),
                    new TableCell({
                        width: { size: 25, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(step[1] || "None")]
                    }),
                    new TableCell({
                        width: { size: 25, type: WidthType.PERCENTAGE },
                        margins: { top: 60, bottom: 60, left: 80, right: 80 },
                        children: [cellPara(step[2])]
                    })
                ]
            })
        );
    });

    const testCaseMetaTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: blackBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        columnSpan: 2,
                        margins: { top: 80, bottom: 80, left: 100, right: 100 },
                        children: [cellPara("Project Name: DreamHome Property Rental and Management System", { bold: true })]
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
                        children: [cellPara(`Test Case ID: ${tc.id}`, { bold: true })]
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
                        children: [cellPara(`Test Priority (Low/Medium/High): ${tc.id.includes("AUTH") || tc.id.includes("CHECK") ? "High" : "Medium"}`, { bold: true })]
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
                        children: [cellPara(`Module Name: ${tc.module}`, { bold: true })]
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
                        children: [cellPara(`Test Title: ${tc.desc}`, { bold: true })]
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
                        children: [cellPara(`Test Description: ${tc.scenario}`, { bold: true })]
                    })
                ]
            })
        ]
    });

    const preConditionsBox = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: blackBorders,
        rows: [
            new TableRow({
                children: [
                    new TableCell({
                        margins: { top: 80, bottom: 80, left: 100, right: 100 },
                        children: [cellPara("Pre-conditions: User has valid access privileges and the property rental portal is running locally.", { bold: true })]
                    })
                ]
            })
        ]
    });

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
                            cellPara("The operation was completed successfully and the database transaction committed. The changes are visible on respective panels.")
                        ]
                    })
                ]
            })
        ]
    });

    docNodes.push(
        new Paragraph({
            spacing: { before: 240, after: 120 },
            keepWithNext: true,
            children: [
                new TextRun({
                    text: `7.16.${idx + 2} Test Case: ${tc.id}`,
                    font: font,
                    size: 22,
                    bold: true,
                    color: navyColor
                })
            ]
        }),
        testCaseMetaTable,
        new Paragraph({ spacing: { before: 80, after: 80 } }),
        preConditionsBox,
        new Paragraph({ spacing: { before: 80, after: 80 } }),
        new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: blackBorders,
            rows: stepsRows
        }),
        new Paragraph({ spacing: { before: 80, after: 80 } }),
        postConditionsBox,
        new Paragraph({ spacing: { before: 180, after: 180 } })
    );
});

docNodes.push(pageBreak());

// ------------------ CHAPTER 8 ------------------
docNodes.push(
    h1("CHAPTER - 8 CONCLUSION"),
    h2("CONCLUSION"),
    p("The DreamHome Property Rental and Management System successfully automates the business processes of real estate agency branches. By executing a clean relational database schema, the system indexes listings, branches, clients, staff, and viewings efficiently, replacing traditional ledger records. With Express.js server routes and a MySQL database backend, operations like property searches, scheduled viewings, and landlord registrations are processed in real-time. Secure cookies maintain credentials privacy, and the interactive portal layout provides landlords and prospective tenants with premium web access, completing a reliable administrative utility."),
    pageBreak()
);

// ------------------ CHAPTER 9 ------------------
docNodes.push(
    h1("CHAPTER - 9 FURTHER ENHANCEMENT"),
    h2("FURTHER ENHANCEMENT"),
    p("While the current portal covers major CRUD tasks, the following upgrades are planned for subsequent system releases:"),
    p("1. Intelligent Property-Client Matching:", { bold: true }),
    p("Implement a backend recommendations matching algorithm that automatically notifies registered clients when a new listing fits their preferred budget, room count, and city criteria."),
    p("2. Integrated Digital Lease and Signature Generator:", { bold: true }),
    p("Integrate document generator APIs to draft legally binding leasing agreements in PDF format and capture electronic signatures from owners and tenants on checkout."),
    p("3. Real-time Maps API Integration:", { bold: true }),
    p("Incorporate Google Maps API listings so clients can visually inspect property coordinates, neighborhoods, and nearby transit routes on details pages."),
    p("4. Automated SMS / Email Notification System:", { bold: true }),
    p("Integrate alerts gateways to notify staff when clients request a viewing, and remind clients of booked appointments via SMS two hours in advance."),
    p("5. Owner Billing and Financial Dashboard:", { bold: true }),
    p("Add an invoice processing page tracking monthly rental splits and staff agency commissions, keeping digital receipts for all payments."),
    pageBreak()
);

// ------------------ CHAPTER 10 ------------------
const mockSchemaSql = `-- DreamHome Property Rental Management Database Schema
CREATE DATABASE IF NOT EXISTS dreamhome;
USE dreamhome;

CREATE TABLE branch (
  branchNo VARCHAR(10) PRIMARY KEY,
  street VARCHAR(100) NOT NULL,
  city VARCHAR(50) NOT NULL,
  postcode VARCHAR(15) NOT NULL
);

CREATE TABLE staff (
  staffNo VARCHAR(10) PRIMARY KEY,
  fName VARCHAR(50) NOT NULL,
  lName VARCHAR(50) NOT NULL,
  position VARCHAR(50) NOT NULL,
  sex CHAR(1) CHECK (sex IN ('M', 'F')),
  DOB DATE NOT NULL,
  salary DECIMAL(10,2) NOT NULL,
  branchNo VARCHAR(10),
  FOREIGN KEY (branchNo) REFERENCES branch(branchNo) ON DELETE SET NULL
);

CREATE TABLE private_owner (
  ownerNo VARCHAR(10) PRIMARY KEY,
  fName VARCHAR(50) NOT NULL,
  lName VARCHAR(50) NOT NULL,
  address VARCHAR(200) NOT NULL,
  telNo VARCHAR(15) NOT NULL,
  email VARCHAR(100) UNIQUE
);

CREATE TABLE property_for_rent (
  propertyNo VARCHAR(10) PRIMARY KEY,
  street VARCHAR(100) NOT NULL,
  city VARCHAR(50) NOT NULL,
  postcode VARCHAR(15) NOT NULL,
  type VARCHAR(20) NOT NULL,
  rooms INT NOT NULL,
  rent DECIMAL(10,2) NOT NULL,
  ownerNo VARCHAR(10),
  staffNo VARCHAR(10),
  branchNo VARCHAR(10),
  FOREIGN KEY (ownerNo) REFERENCES private_owner(ownerNo) ON DELETE CASCADE,
  FOREIGN KEY (staffNo) REFERENCES staff(staffNo) ON DELETE SET NULL,
  FOREIGN KEY (branchNo) REFERENCES branch(branchNo) ON DELETE CASCADE
);

CREATE TABLE client (
  clientNo VARCHAR(10) PRIMARY KEY,
  fName VARCHAR(50) NOT NULL,
  lName VARCHAR(50) NOT NULL,
  telNo VARCHAR(15) NOT NULL,
  prefType VARCHAR(20),
  maxRent DECIMAL(10,2)
);

CREATE TABLE viewing (
  id INT AUTO_INCREMENT PRIMARY KEY,
  clientNo VARCHAR(10),
  propertyNo VARCHAR(10),
  viewDate DATE NOT NULL,
  comment TEXT,
  FOREIGN KEY (clientNo) REFERENCES client(clientNo) ON DELETE CASCADE,
  FOREIGN KEY (propertyNo) REFERENCES property_for_rent(propertyNo) ON DELETE CASCADE
);`;

const mockServerJs = `const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Routing modules
const authRoutes = require('./routes/auth');
const rentalRoutes = require('./routes/rentals');

app.use('/api/auth', authRoutes);
app.use('/api/rentals', rentalRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(\`DreamHome portal running on port \${PORT}\`));`;

const mockRoutesAdminJs = `const express = require('express');
const router = express.Router();
const db = require('../config/db');

// List all registered branches
router.get('/branches', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM branch ORDER BY branchNo');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Register new property
router.post('/properties', async (req, res) => {
  const { propertyNo, street, city, postcode, type, rooms, rent, ownerNo, staffNo, branchNo } = req.body;
  try {
    const query = \`INSERT INTO property_for_rent (propertyNo, street, city, postcode, type, rooms, rent, ownerNo, staffNo, branchNo) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)\`;
    await db.query(query, [propertyNo, street, city, postcode, type, rooms, rent, ownerNo, staffNo, branchNo]);
    res.status(201).json({ message: 'Property registered successfully!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;`;

const mockIndexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>DreamHome Landlord & Rental Portal</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body class="dark-theme">
  <header>
    <h1>DreamHome Rental Agency</h1>
  </header>
  <main>
    <section id="login-container">
      <h2>Portal Login</h2>
      <form id="login-form">
        <input type="text" id="username" placeholder="Username" required>
        <input type="password" id="password" placeholder="Password" required>
        <button type="submit">Sign In</button>
      </form>
    </section>
  </main>
</body>
</html>`;

const mockAdminHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <title>DreamHome Admin Console</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body class="dark-theme">
  <div class="sidebar">
    <h2>DreamHome Admin</h2>
    <a href="#branches">Branches</a>
    <a href="#staff">Staff Roster</a>
    <a href="#properties">Rental Listings</a>
  </div>
  <div class="main-content">
    <h1>System Administration Dashboard</h1>
    <section id="stats-panel">
      <!-- Stats widgets will load dynamically -->
    </section>
  </div>
</body>
</html>`;

const mockClientHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <title>DreamHome Client Portal</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body class="dark-theme">
  <header>
    <h1>Client Dashboard</h1>
  </header>
  <main>
    <section id="search-section">
      <h2>Search Available Properties</h2>
      <input type="text" id="search-city" placeholder="City (e.g. Glasgow)">
      <button id="search-btn">Search Matches</button>
    </section>
  </main>
</body>
</html>`;

docNodes.push(
    h1("CHAPTER - 10 APPENDICIES"),
    h2("10.1 SAMPLE CODE"),
    
    h3("10.1.1 Database Schema (schema.sql):"),
    codeBlock(mockSchemaSql),
    
    h3("10.1.2 Server Engine (server.js):"),
    codeBlock(mockServerJs),
    
    h3("10.1.3 Routing Handlers (routes/admin.js):"),
    codeBlock(mockRoutesAdminJs),
    
    h3("10.1.4 Login Portal HTML (public/index.html):"),
    codeBlock(mockIndexHtml),
    
    h3("10.1.5 Admin Panel HTML (public/admin.html):"),
    codeBlock(mockAdminHtml),
    
    h3("10.1.6 Client Dashboard HTML (public/client.html):"),
    codeBlock(mockClientHtml),
    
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
    p("1. Connolly, T. and Begg, C. (2015) Database Systems: A Practical Approach to Design, Implementation, and Management. 6th Edition, Pearson Education, Boston."),
    p("2. Pressman, R.S. (2014) Software Engineering: A Practitioner's Approach. 8th Edition, McGraw-Hill, New York.")
);

// Assemble Document
const dreamHomeDoc = new Document({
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

console.log('Writing to file: dreamhome.docx & DREAMHOME DOCS.docx');
Packer.toBuffer(dreamHomeDoc).then((buffer) => {
    fs.writeFileSync(path.join(__dirname, 'dreamhome.docx'), buffer);
    fs.writeFileSync(path.join(__dirname, 'DREAMHOME DOCS.docx'), buffer);
    console.log('Success! Files saved as dreamhome.docx and DREAMHOME DOCS.docx');
}).catch((err) => {
    console.error('Error writing documents:', err);
});
