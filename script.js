
// ========================================
// SEATCRAFT - EXAM SEATING OPTIMIZER
// ========================================

let students = [];
let seats = [];
let allocation = [];

const demoStudents = [
    { roll: "101", name: "Aarav", subject: "Maths", accessibility: false },
    { roll: "102", name: "Diya", subject: "Science", accessibility: false },
    { roll: "103", name: "Rohan", subject: "Maths", accessibility: false },
    { roll: "104", name: "Anaya", subject: "English", accessibility: true },
    { roll: "105", name: "Kabir", subject: "Science", accessibility: false },
    { roll: "106", name: "Meera", subject: "Maths", accessibility: false },
    { roll: "107", name: "Ishaan", subject: "English", accessibility: false },
    { roll: "108", name: "Sara", subject: "Science", accessibility: true },
    { roll: "109", name: "Arjun", subject: "Maths", accessibility: false },
    { roll: "110", name: "Kiara", subject: "English", accessibility: false },
    { roll: "111", name: "Vivaan", subject: "Science", accessibility: false },
    { roll: "112", name: "Myra", subject: "Maths", accessibility: false },
    { roll: "113", name: "Reyansh", subject: "English", accessibility: false },
    { roll: "114", name: "Aadhya", subject: "Science", accessibility: false },
    { roll: "115", name: "Advait", subject: "Maths", accessibility: false }
];

const roomLayouts = {
    "1": { rows: 4, columns: 5 },
    "2": { rows: 5, columns: 6 },
    "3": { rows: 6, columns: 6 }
};

// ========================================
// HELPER FUNCTIONS
// ========================================

function getElement(id) {
    return document.getElementById(id);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

function csvCell(value) {
    return '"' + String(value).replace(/"/g, '""') + '"';
}

// ========================================
// STUDENT MANAGEMENT
// ========================================

function loadDemo() {
    students = demoStudents.map(student => ({ ...student }));
    allocation = [];

    showStudents();
    clearAllocationDisplay();

    getElement("allocationMessage").textContent =
        "Sample students loaded successfully.";
}

function showStudents() {
    getElement("studentCount").textContent =
        students.length + " students loaded.";

    let html = `
        <table>
            <tr>
                <th>Roll Number</th>
                <th>Name</th>
                <th>Subject</th>
                <th>Accessibility</th>
            </tr>`;

    students.forEach(student => {
        html += `
            <tr>
                <td>${escapeHTML(student.roll)}</td>
                <td>${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.subject)}</td>
                <td>${student.accessibility ? "Yes" : "No"}</td>
            </tr>`;
    });

    html += "</table>";

    getElement("studentTable").innerHTML = html;
}

// CSV parser supporting quoted values and commas inside quotes
function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"' && quoted && next === '"') {
            cell += '"';
            i++;
        } else if (char === '"') {
            quoted = !quoted;
        } else if (char === "," && !quoted) {
            row.push(cell.trim());
            cell = "";
        } else if ((char === "\n" || char === "\r") && !quoted) {
            if (char === "\r" && next === "\n") i++;

            row.push(cell.trim());

            if (row.some(value => value !== "")) {
                rows.push(row);
            }

            row = [];
            cell = "";
        } else {
            cell += char;
        }
    }

    if (quoted) {
        throw new Error("CSV contains an unclosed quotation mark.");
    }

    row.push(cell.trim());

    if (row.some(value => value !== "")) {
        rows.push(row);
    }

    return rows;
}

function importCSV(file) {
    const reader = new FileReader();

    reader.onload = function(event) {
        try {
            const rows = parseCSV(event.target.result);

            if (rows.length < 2) {
                throw new Error("CSV file has no student records.");
            }

            const headers = rows[0].map(h =>
                h.trim().toLowerCase().replace(/^\uFEFF/, "")
            );

            const required = [
                "roll_no",
                "name",
                "subject",
                "accessibility"
            ];

            required.forEach(header => {
                if (!headers.includes(header)) {
                    throw new Error("Missing CSV column: " + header);
                }
            });

            const index = {};
            required.forEach(header => {
                index[header] = headers.indexOf(header);
            });

            const imported = rows.slice(1).map((row, rowIndex) => {
                if (row.length !== headers.length) {
                    throw new Error(
                        "Incorrect number of values on CSV row " +
                        (rowIndex + 2)
                    );
                }

                const roll = row[index.roll_no].trim();
                const name = row[index.name].trim();
                const subject = row[index.subject].trim();
                const access = row[index.accessibility].trim().toLowerCase();

                if (!roll || !name || !subject) {
                    throw new Error(
                        "Missing student information on row " +
                        (rowIndex + 2)
                    );
                }

                if (access !== "yes" && access !== "no") {
                    throw new Error(
                        "Accessibility must be Yes or No on row " +
                        (rowIndex + 2)
                    );
                }

                return {
                    roll,
                    name,
                    subject,
                    accessibility: access === "yes"
                };
            });

            const rollNumbers = imported.map(s => s.roll);

            if (new Set(rollNumbers).size !== rollNumbers.length) {
                throw new Error("Duplicate roll numbers found.");
            }

            students = imported;
            allocation = [];

            showStudents();
            clearAllocationDisplay();

            getElement("allocationMessage").textContent =
                "CSV imported successfully.";

        } catch (error) {
            alert(error.message);
        }
    };

    reader.readAsText(file);
}

// ========================================
// CLASSROOM MANAGEMENT
// ========================================

function createClassroom() {
    const selected = getElement("classroom").value;

    if (roomLayouts[selected]) {
        getElement("rows").value = roomLayouts[selected].rows;
        getElement("columns").value = roomLayouts[selected].columns;
    }

    const rows = Number(getElement("rows").value);
    const columns = Number(getElement("columns").value);

    if (
        !Number.isInteger(rows) ||
        !Number.isInteger(columns) ||
        rows < 1 || rows > 12 ||
        columns < 1 || columns > 12
    ) {
        alert("Rows and seats per row must be between 1 and 12.");
        return;
    }

    seats = [];

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < columns; c++) {
            seats.push({
                id: `R${r + 1}-S${c + 1}`,
                row: r,
                col: c,
                status: "available",
                student: null
            });
        }
    }

    allocation = [];
    drawClassroom();
    clearAllocationDisplay();

    getElement("allocationMessage").textContent =
        "Classroom created: " + rows + " rows and " +
        columns + " seats per row.";
}

function drawClassroom() {
    let html = "";

    const rows = Number(getElement("rows").value);
    const columns = Number(getElement("columns").value);

    for (let r = 0; r < rows; r++) {
        html += '<div class="seat-row">';

        for (let c = 0; c < columns; c++) {
            const seat = seats.find(s => s.row === r && s.col === c);

            if (!seat) continue;

            const occupied = Boolean(seat.student);
            const className = occupied ? "occupied" : seat.status;

            html += `
                <button
                    class="seat ${className}"
                    data-seat-id="${seat.id}"
                    ${occupied ? "disabled" : ""}
                    title="${seat.id} - ${seat.status}">
                    ${seat.id}
                    ${occupied
                        ? "<br>" + escapeHTML(seat.student.roll)
                        : ""}
                </button>`;
        }

        html += "</div>";
    }

    getElement("classroomLayout").innerHTML = html;
}

function changeSeat(id) {
    const seat = seats.find(s => s.id === id);

    if (!seat || seat.student) return;

    const statuses = ["available", "broken", "accessible"];
    const current = statuses.indexOf(seat.status);

    seat.status = statuses[(current + 1) % statuses.length];

    drawClassroom();
}

// ========================================
// SEATING PENALTY
// ========================================

// Horizontal and vertical neighbouring seats count as adjacent.
// Diagonal seats are not treated as adjacent.
function adjacent(seatA, seatB) {
    const rowDifference = Math.abs(seatA.row - seatB.row);
    const columnDifference = Math.abs(seatA.col - seatB.col);

    return rowDifference + columnDifference === 1;
}

function calculatePenalty(items) {
    let subjectPenalty = 0;
    let rollPenalty = 0;

    for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
            const first = items[i];
            const second = items[j];

            if (!adjacent(first.seat, second.seat)) continue;

            if (first.student.subject === second.student.subject) {
                subjectPenalty += 10;
            }

            const rollA = Number(first.student.roll);
            const rollB = Number(second.student.roll);

            if (
                Number.isFinite(rollA) &&
                Number.isFinite(rollB) &&
                Math.abs(rollA - rollB) === 1
            ) {
                rollPenalty += 5;
            }
        }
    }

    return {
        subjectPenalty,
        rollPenalty,
        total: subjectPenalty + rollPenalty
    };
}

// ========================================
// AUTOMATIC SEATING ALLOCATION
// ========================================

function allocateStudents() {
    if (students.length === 0) {
        alert("Please load or upload student data first.");
        return;
    }

    const usableSeats = seats.filter(
        seat => seat.status !== "broken"
    );

    const accessibleStudents = students.filter(
        student => student.accessibility
    );

    const normalStudents = students.filter(
        student => !student.accessibility
    );

    const accessibleSeats = usableSeats.filter(
        seat => seat.status === "accessible"
    );

    const normalSeats = usableSeats.filter(
        seat => seat.status === "available"
    );

    if (students.length > usableSeats.length) {
        alert("Not enough usable seats for all students.");
        return;
    }

    if (accessibleStudents.length > accessibleSeats.length) {
        alert(
            "Not enough accessible seats. Please mark more seats as accessible."
        );
        return;
    }

    let bestArrangement = null;
    let lowestPenalty = Infinity;

    // Try several different seating arrangements.
    for (let attempt = 0; attempt < 250; attempt++) {
        const specialSeats = shuffle(accessibleSeats);
        const ordinarySeats = shuffle(normalSeats);

        const specialStudents = shuffle(accessibleStudents);
        const ordinaryStudents = shuffle(normalStudents);

        const arrangement = [];

        specialStudents.forEach((student, index) => {
            arrangement.push({
                student,
                seat: specialSeats[index]
            });
        });

        // Normal students may use remaining accessible seats
        // as well as ordinary available seats.
        const remainingSeats = [
            ...specialSeats.slice(specialStudents.length),
            ...ordinarySeats
        ];

        if (ordinaryStudents.length > remainingSeats.length) {
            continue;
        }

        ordinaryStudents.forEach((student, index) => {
            arrangement.push({
                student,
                seat: remainingSeats[index]
            });
        });

        const penalty = calculatePenalty(arrangement).total;

        if (penalty < lowestPenalty) {
            lowestPenalty = penalty;
            bestArrangement = arrangement;
        }
    }

    if (!bestArrangement) {
        alert("Unable to create a valid seating arrangement.");
        return;
    }

    allocation = bestArrangement;

    seats.forEach(seat => {
        seat.student = null;
    });

    allocation.forEach(item => {
        item.seat.student = item.student;
    });

    drawClassroom();
    showAllocation();

    getElement("allocationMessage").textContent =
        "Seating arrangement generated successfully!";
}

// ========================================
// DISPLAY SEATING ARRANGEMENT
// ========================================

function showAllocation() {
    let html = `
        <table>
            <tr>
                <th>Roll Number</th>
                <th>Name</th>
                <th>Subject</th>
                <th>Seat Number</th>
            </tr>`;

    allocation.forEach(item => {
        html += `
            <tr>
                <td>${escapeHTML(item.student.roll)}</td>
                <td>${escapeHTML(item.student.name)}</td>
                <td>${escapeHTML(item.student.subject)}</td>
                <td>${item.seat.id}</td>
            </tr>`;
    });

    html += "</table>";

    getElement("seatingResult").innerHTML = html;

    showPenalty();
}

// ========================================
// PENALTY REPORT
// ========================================

function showPenalty() {
    const result = calculatePenalty(allocation);

    getElement("penaltyResult").textContent =
        "Total Penalty: " + result.total;

    getElement("penaltyTable").innerHTML = `
        <table>
            <tr>
                <th>Penalty Type</th>
                <th>Penalty Points</th>
            </tr>
            <tr>
                <td>Same subject adjacency</td>
                <td>${result.subjectPenalty}</td>
            </tr>
            <tr>
                <td>Consecutive roll numbers</td>
                <td>${result.rollPenalty}</td>
            </tr>
            <tr>
                <th>Total Penalty</th>
                <th>${result.total}</th>
            </tr>
        </table>`;
}

// ========================================
// SEARCH STUDENT
// ========================================

function searchStudent() {
    const roll = getElement("searchRoll").value.trim();

    if (!roll) {
        getElement("searchResult").textContent =
            "Please enter a roll number.";
        return;
    }

    const found = allocation.find(
        item => item.student.roll === roll
    );

    getElement("searchResult").textContent = found
        ? `${found.student.name} is seated at ${found.seat.id}.`
        : "Student not found in the current seating arrangement.";
}

// ========================================
// MANUAL SEAT SWAPPING
// ========================================

function swapStudents() {
    const roll1 = getElement("rollOne").value.trim();
    const roll2 = getElement("rollTwo").value.trim();

    if (!roll1 || !roll2 || roll1 === roll2) {
        alert("Enter two different roll numbers.");
        return;
    }

    const first = allocation.find(
        item => item.student.roll === roll1
    );

    const second = allocation.find(
        item => item.student.roll === roll2
    );

    if (!first || !second) {
        alert("Both students must be allocated first.");
        return;
    }

    if (
        first.seat.status === "accessible" &&
        !second.student.accessibility
    ) {
        alert("This accessible seat is reserved for an accessibility student.");
        return;
    }

    if (
        second.seat.status === "accessible" &&
        !first.student.accessibility
    ) {
        alert("This accessible seat is reserved for an accessibility student.");
        return;
    }

    const temporarySeat = first.seat;

    first.seat = second.seat;
    second.seat = temporarySeat;

    first.seat.student = first.student;
    second.seat.student = second.student;

    drawClassroom();
    showAllocation();

    getElement("swapMessage").textContent =
        "Seats swapped successfully. Penalty report updated.";
}

// ========================================
// CLEAR ALLOCATION
// ========================================

function clearAllocationDisplay() {
    getElement("seatingResult").innerHTML = "";
    getElement("penaltyTable").innerHTML = "";

    getElement("penaltyResult").textContent =
        "No seating arrangement generated.";

    getElement("searchResult").textContent = "";
    getElement("swapMessage").textContent = "";
}

function clearAllocation() {
    allocation = [];

    seats.forEach(seat => {
        seat.student = null;
    });

    drawClassroom();
    clearAllocationDisplay();

    getElement("allocationMessage").textContent =
        "Seating arrangement cleared.";
}

// ========================================
// EXPORT SEATING CSV
// ========================================

function exportCSV() {
    if (allocation.length === 0) {
        alert("Generate a seating arrangement first.");
        return;
    }

    const rows = [
        ["Roll Number", "Name", "Subject", "Seat Number"]
    ];

    allocation.forEach(item => {
        rows.push([
            item.student.roll,
            item.student.name,
            item.student.subject,
            item.seat.id
        ]);
    });

    const csv = rows.map(row =>
        row.map(csvCell).join(",")
    ).join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "SeatCraft_Seating_Plan.csv";
    link.click();

    URL.revokeObjectURL(url);
}

// ========================================
// BUTTON EVENTS
// ========================================

getElement("loadDemoBtn").addEventListener("click", loadDemo);

getElement("csvFile").addEventListener("change", function(event) {
    const file = event.target.files[0];

    if (file) {
        importCSV(file);
    }
});

getElement("classroom").addEventListener("change", function() {
    createClassroom();
});

getElement("createRoomBtn").addEventListener("click", createClassroom);

getElement("classroomLayout").addEventListener("click", function(event) {
    const button = event.target.closest("[data-seat-id]");

    if (button) {
        changeSeat(button.dataset.seatId);
    }
});

getElement("allocateBtn").addEventListener("click", allocateStudents);
getElement("clearBtn").addEventListener("click", clearAllocation);
getElement("searchBtn").addEventListener("click", searchStudent);
getElement("swapBtn").addEventListener("click", swapStudents);
getElement("exportBtn").addEventListener("click", exportCSV);

getElement("printBtn").addEventListener("click", function() {
    if (allocation.length === 0) {
        alert("Generate a seating arrangement before printing.");
        return;
    }

    window.print();
});

// Create the initial classroom.
createClassroom();
