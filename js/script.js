/* =========================================
   STUDENT TASK MANAGER
   COMPLETE JAVASCRIPT
========================================= */

const $ = id => document.getElementById(id);
const KEY = "studentManagerV2";

const defaults = {
    name: "Student",
    goal: 120,
    tasks: [],
    notes: [],
    sessions: 0,
    studyMinutes: 0,
    activity: [],
    dark: false,
    xp: 0
};

let data;

try {
    data = {
        ...defaults,
        ...JSON.parse(localStorage.getItem(KEY) || "{}")
    };
} catch {
    data = { ...defaults };
}

if (!Array.isArray(data.tasks)) data.tasks = [];
if (!Array.isArray(data.notes)) data.notes = [];
if (!Array.isArray(data.activity)) data.activity = [];

let editingTask = null;
let editingNote = null;

let month = new Date().getMonth();
let year = new Date().getFullYear();

let timerInterval = null;
let seconds = 1500;
let mode = "study";

// =========================================
// COMMON FUNCTIONS
// =========================================

function save() {
    localStorage.setItem(KEY, JSON.stringify(data));
}

function today() {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function createId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function el(tag, text = "", cls = "") {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = cls;
    return e;
}

function completed(task) {
    return task.status === "done" ||
           task.status === "completed";
}

function normalizeStatus(status) {
    return status === "completed" ? "done" : status;
}

function activity() {
    if (!data.activity.includes(today())) {
        data.activity.push(today());
    }

    save();
}

function streak() {
    const dates = new Set(data.activity);
    let d = new Date();

    if (!dates.has(today())) {
        d.setDate(d.getDate() - 1);
    }

    let count = 0;

    while (true) {
        const date =
            `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

        if (!dates.has(date)) break;

        count++;
        d.setDate(d.getDate() - 1);
    }

    return count;
}

// =========================================
// NAVIGATION
// =========================================

document.querySelectorAll(".nav").forEach(btn => {

    btn.addEventListener("click", () => {

        const page = btn.dataset.page;

        document.querySelectorAll(".page").forEach(p => {
            p.classList.toggle("active", p.id === page);
        });

        document.querySelectorAll(".nav").forEach(n => {
            n.classList.remove("active");
        });

        btn.classList.add("active");

        $("pageTitle").textContent = btn.textContent.trim();

        $("sidebar").classList.remove("open");

        renderAll();
    });

});

$("menuBtn").onclick = () => {
    $("sidebar").classList.toggle("open");
};

// =========================================
// DARK MODE
// =========================================

function applyTheme() {

    document.body.classList.toggle("dark", data.dark);

    $("themeBtn").textContent =
        data.dark ? "☀️ Light Mode" : "🌙 Dark Mode";
}

$("themeBtn").onclick = () => {

    data.dark = !data.dark;

    applyTheme();
    save();

};

// =========================================
// TASK MANAGEMENT
// =========================================

function resetTask() {

    $("taskForm").reset();

    editingTask = null;

    $("taskFormTitle").textContent = "➕ Create Task";

    $("cancelEdit").hidden = true;
}

$("taskForm").addEventListener("submit", e => {

    e.preventDefault();

    const name = $("taskName").value.trim();
    const subject = $("subject").value.trim();
    const deadline = $("deadline").value;

    if (!name || !subject || !deadline) return;

    const status = normalizeStatus($("status").value);

    if (editingTask) {

        const task = data.tasks.find(t => t.id === editingTask);

        if (task) {

            Object.assign(task, {
                name,
                subject,
                deadline,
                priority: $("priority").value,
                status
            });

            if (status === "done" && !task.xpAwarded) {
                data.xp += 10;
                task.xpAwarded = true;
            }

        }

    } else {

        const task = {
            id: createId(),
            name,
            subject,
            deadline,
            priority: $("priority").value,
            status,
            xpAwarded: status === "done",
            created: today()
        };

        data.tasks.push(task);

        if (status === "done") {
            data.xp += 10;
        }

    }

    activity();
    save();
    resetTask();
    renderAll();

});

$("cancelEdit").onclick = resetTask;

function editTask(taskId) {

    const t = data.tasks.find(x => x.id === taskId);

    if (!t) return;

    editingTask = taskId;

    $("taskName").value = t.name;
    $("subject").value = t.subject;
    $("deadline").value = t.deadline;
    $("priority").value = t.priority;
    $("status").value = completed(t) ? "done" : t.status;

    $("taskFormTitle").textContent = "Edit Task";
    $("cancelEdit").hidden = false;

    $("taskForm").scrollIntoView({
        behavior: "smooth"
    });

}

function deleteTask(taskId) {

    if (!confirm("Delete this task?")) return;

    data.tasks = data.tasks.filter(t => t.id !== taskId);

    if (editingTask === taskId) {
        resetTask();
    }

    save();
    renderAll();

}

function toggleTask(taskId) {

    const t = data.tasks.find(x => x.id === taskId);

    if (!t) return;

    if (!completed(t)) {

        t.status = "done";

        if (!t.xpAwarded) {
            data.xp += 10;
            t.xpAwarded = true;
        }

        activity();

    } else {

        t.status = "todo";

    }

    save();
    renderAll();

}

function renderTasks() {

    const list = $("taskList");
    list.replaceChildren();

    const search = $("search").value.toLowerCase();
    const filter = $("filter").value;

    const tasks = data.tasks.filter(t => {

        const matchSearch =
            t.name.toLowerCase().includes(search) ||
            t.subject.toLowerCase().includes(search);

        const overdue =
            !completed(t) && t.deadline < today();

        let matchFilter = true;

        if (filter === "overdue") {
            matchFilter = overdue;
        } else if (filter === "pending") {
            matchFilter = !completed(t);
        } else if (filter !== "all") {
            matchFilter = t.status === filter;
        }

        return matchSearch && matchFilter;

    });

    tasks.sort((a,b) => a.deadline.localeCompare(b.deadline));

    if (!tasks.length) {
        list.append(el("p", "No tasks found. Add your first task!"));
        return;
    }

    tasks.forEach(t => {

        const box = el("div", "", "task");
        const details = el("div");

        details.append(
            el("strong", t.name),
            el("p", `${t.subject} | ${t.deadline}`),
            el("span", `${t.priority} | ${completed(t) ? "Completed" : t.status}`)
        );

        if (!completed(t) && t.deadline < today()) {
            details.append(el("p", "Overdue!", "overdue"));
        }

        const actions = el("div", "", "actions");

        const done = el(
            "button",
            completed(t) ? "Undo" : "Complete",
            "green"
        );

        done.onclick = () => toggleTask(t.id);

        const edit = el("button", "Edit", "orange");
        edit.onclick = () => editTask(t.id);

        const del = el("button", "Delete", "red");
        del.onclick = () => deleteTask(t.id);

        actions.append(done, edit, del);

        box.append(details, actions);
        list.append(box);

    });

}

$("search").addEventListener("input", renderTasks);
$("filter").addEventListener("change", renderTasks);

// =========================================
// DASHBOARD
// =========================================

function renderDashboard() {

    const total = data.tasks.length;

    const done = data.tasks.filter(completed).length;

    const pending = total - done;

    const progress = total
        ? Math.round(done / total * 100)
        : 0;

    $("welcome").textContent =
        "Welcome, " + data.name + "!";

    $("total").textContent = total;
    $("pending").textContent = pending;
    $("completed").textContent = done;
    $("streak").textContent = streak();

    $("progressText").textContent =
        progress + "% completed";

    $("progressBar").style.width =
        progress + "%";

    const level = Math.floor(data.xp / 100) + 1;

    $("level").textContent = "Level " + level;

    $("xp").textContent =
        (data.xp % 100) + "/100 XP";

    $("xpBar").style.width =
        (data.xp % 100) + "%";

    const upcoming = $("upcoming");

    upcoming.replaceChildren();

    const tasks = data.tasks
        .filter(t => !completed(t))
        .sort((a,b) => a.deadline.localeCompare(b.deadline))
        .slice(0,5);

    if (!tasks.length) {
        upcoming.append(el("p", "No upcoming tasks."));
    }

    tasks.forEach(t => {

        upcoming.append(
            el("div", `${t.name} - ${t.deadline}`, "task")
        );

    });

}

// =========================================
// ATTRACTIVE CALENDAR
// =========================================

function renderCalendar() {

    const grid = $("calendarGrid");

    grid.replaceChildren();

    $("monthTitle").textContent =
        new Date(year, month).toLocaleString(
            "default",
            { month: "long" }
        ) + " " + year;

    ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(day => {

        grid.append(
            el("div", day, "day weekday")
        );

    });

    const first = new Date(year, month, 1).getDay();

    const total = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < first; i++) {
        grid.append(el("div", "", "day empty-day"));
    }

    for (let day = 1; day <= total; day++) {

        const date =
            `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

        const cell = el("div", "", "day");

        if (date === today()) {
            cell.classList.add("today");
        }

        cell.append(el("strong", String(day)));

        const dayTasks = data.tasks.filter(
            t => t.deadline === date
        );

        dayTasks.forEach(t => {

            const event = el(
                "div",
                t.name,
                "event"
            );

            if (completed(t)) {
                event.style.background = "#dcefe2";
                event.style.color = "#247348";
            } else if (t.priority === "High") {
                event.style.background = "#ffe4df";
                event.style.color = "#a83c2b";
            }

            cell.append(event);

        });

        grid.append(cell);

    }

}

$("prevMonth").onclick = () => {

    month--;

    if (month < 0) {
        month = 11;
        year--;
    }

    renderCalendar();

};

$("nextMonth").onclick = () => {

    month++;

    if (month > 11) {
        month = 0;
        year++;
    }

    renderCalendar();

};

// =========================================
// POMODORO TIMER
// =========================================

function showTimer() {

    $("timer").textContent =
        String(Math.floor(seconds / 60)).padStart(2,"0") +
        ":" +
        String(seconds % 60).padStart(2,"0");

}

function setMode(value) {

    clearInterval(timerInterval);

    timerInterval = null;

    mode = value;

    seconds = mode === "study" ? 1500 : 300;

    showTimer();

}

$("studyMode").onclick = () => setMode("study");
$("breakMode").onclick = () => setMode("break");

$("startTimer").onclick = () => {

    if (timerInterval) return;

    timerInterval = setInterval(() => {

        seconds--;

        showTimer();

        if (seconds <= 0) {

            clearInterval(timerInterval);

            timerInterval = null;

            if (mode === "study") {

                data.sessions++;
                data.studyMinutes += 25;
                data.xp += 5;

                activity();
                save();

                alert("Great work! Study session completed.");

            } else {

                alert("Break completed!");

            }

            $("sessions").textContent =
                "Completed study sessions: " + data.sessions;

            setMode(mode === "study" ? "break" : "study");

            renderDashboard();
            renderAnalytics();
            renderAchievements();

        }

    }, 1000);

};

$("pauseTimer").onclick = () => {

    clearInterval(timerInterval);

    timerInterval = null;

};

$("resetTimer").onclick = () => setMode(mode);

// =========================================
// STUDY NOTES
// =========================================

function resetNote() {

    $("noteForm").reset();

    editingNote = null;

    $("cancelNote").hidden = true;

}

$("noteForm").addEventListener("submit", e => {

    e.preventDefault();

    const title = $("noteTitle").value.trim();
    const subject = $("noteSubject").value.trim();
    const body = $("noteBody").value.trim();

    if (!title || !subject || !body) return;

    if (editingNote) {

        const note = data.notes.find(n => n.id === editingNote);

        if (note) {
            Object.assign(note, {
                title,
                subject,
                body
            });
        }

    } else {

        data.notes.push({
            id: createId(),
            title,
            subject,
            body
        });

    }

    activity();
    save();
    resetNote();
    renderNotes();
    renderAchievements();

});

$("cancelNote").onclick = resetNote;

function editNote(noteId) {

    const n = data.notes.find(x => x.id === noteId);

    if (!n) return;

    editingNote = noteId;

    $("noteTitle").value = n.title;
    $("noteSubject").value = n.subject;
    $("noteBody").value = n.body;

    $("cancelNote").hidden = false;

    $("noteForm").scrollIntoView({
        behavior: "smooth"
    });

}

function deleteNote(noteId) {

    if (!confirm("Delete this note?")) return;

    data.notes = data.notes.filter(n => n.id !== noteId);

    save();
    renderNotes();
    renderAchievements();

}

function renderNotes() {

    const list = $("noteList");

    list.replaceChildren();

    if (!data.notes.length) {
        list.append(el("p", "No notes saved yet."));
        return;
    }

    data.notes.forEach(n => {

        const box = el("div", "", "note");

        box.append(
            el("h3", n.title),
            el("p", n.subject),
            el("p", n.body)
        );

        const edit = el("button", "Edit", "orange");

        edit.onclick = () => editNote(n.id);

        const del = el("button", "Delete", "red");

        del.onclick = () => deleteNote(n.id);

        box.append(edit, del);

        list.append(box);

    });

}

// =========================================
// ANALYTICS
// =========================================

function renderAnalytics() {

    const chart = $("subjectChart");

    chart.replaceChildren();

    const subjects = {};

    data.tasks.forEach(t => {

        const s = t.subject || "General";

        if (!subjects[s]) {
            subjects[s] = {
                total: 0,
                done: 0
            };
        }

        subjects[s].total++;

        if (completed(t)) {
            subjects[s].done++;
        }

    });

    if (!Object.keys(subjects).length) {
        chart.append(el("p", "Add tasks to see analytics."));
    }

    Object.entries(subjects).forEach(([name, info]) => {

        const percent =
            Math.round(info.done / info.total * 100);

        const row = el("div", "", "chart-row");

        row.append(
            el("strong", name),
            el("span", `${info.done}/${info.total} completed`)
        );

        const track = el("div", "", "track");

        const fill = el("div", "", "fill");

        fill.style.width = percent + "%";

        track.append(fill);

        row.append(track);

        chart.append(row);

    });

    $("summary").textContent =
        `${data.tasks.filter(completed).length} tasks completed. ` +
        `${data.sessions} focus sessions completed. ` +
        `${data.notes.length} notes saved.`;

}

// =========================================
// CLICKABLE ACHIEVEMENT BADGES
// =========================================

function renderAchievements() {

    const list = $("badgeList");

    list.replaceChildren();

    const done = data.tasks.filter(completed).length;

    const achievements = [

        {
            icon: "🌱",
            name: "First Step",
            description: "Complete your first task.",
            unlocked: done >= 1
        },

        {
            icon: "📚",
            name: "Task Master",
            description: "Complete 5 tasks successfully.",
            unlocked: done >= 5
        },

        {
            icon: "🏆",
            name: "High Achiever",
            description: "Complete 10 tasks.",
            unlocked: done >= 10
        },

        {
            icon: "⏱️",
            name: "Focus Starter",
            description: "Complete your first study session.",
            unlocked: data.sessions >= 1
        },

        {
            icon: "🔥",
            name: "Focus Champion",
            description: "Complete 10 study sessions.",
            unlocked: data.sessions >= 10
        },

        {
            icon: "📝",
            name: "Note Keeper",
            description: "Create 5 study notes.",
            unlocked: data.notes.length >= 5
        },

        {
            icon: "⭐",
            name: "Consistency",
            description: "Maintain a 7-day activity streak.",
            unlocked: streak() >= 7
        }

    ];

    achievements.forEach(item => {

        const card = el(
            "div",
            "",
            item.unlocked
                ? "badge-card unlocked"
                : "badge-card locked"
        );

        card.tabIndex = 0;

        card.setAttribute("role", "button");
        card.setAttribute("aria-expanded", "false");

        card.append(
            el("div", item.icon, "badge-icon"),
            el("strong", item.name),
            el(
                "div",
                item.unlocked ? "🏅 Unlocked" : "🔒 Locked",
                "badge-status"
            )
        );

        const details = el("div", "", "badge-details");

        details.textContent =
            item.description + " " +
            (
                item.unlocked
                    ? "Congratulations! You earned this badge."
                    : "Keep working to unlock this badge."
            );

        details.hidden = true;

        card.append(details);

        function toggleDetails() {

            details.hidden = !details.hidden;

            card.setAttribute(
                "aria-expanded",
                String(!details.hidden)
            );

        }

        card.addEventListener("click", toggleDetails);

        card.addEventListener("keydown", event => {

            if (event.key === "Enter" || event.key === " ") {

                event.preventDefault();

                toggleDetails();

            }

        });

        list.append(card);

    });

}

// =========================================
// PROFILE SETTINGS
// =========================================

function loadSettings() {

    $("studentName").value = data.name;

    $("goal").value = data.goal;

}

$("profileForm").addEventListener("submit", e => {

    e.preventDefault();

    const name = $("studentName").value.trim();

    const goal = Number($("goal").value);

    if (!name || !Number.isFinite(goal) ||
        goal < 1 || goal > 1440) {

        alert("Enter a valid name and daily goal.");

        return;

    }

    data.name = name;
    data.goal = goal;

    save();

    renderDashboard();

    alert("Profile saved successfully!");

});

// =========================================
// EXPORT DATA
// =========================================

$("exportBtn").onclick = () => {

    const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;

    a.download = "student-manager-backup.json";

    a.click();

    URL.revokeObjectURL(url);

};

// =========================================
// IMPORT DATA
// =========================================

$("importFile").addEventListener("change", e => {

    const file = e.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {

        try {

            const imported = JSON.parse(reader.result);

            if (
                !imported ||
                !Array.isArray(imported.tasks) ||
                !Array.isArray(imported.notes)
            ) {
                throw new Error("Invalid backup");
            }

            data = {
                ...defaults,
                ...imported
            };

            data.tasks.forEach(t => {
                t.status = normalizeStatus(t.status);
            });

            save();
            loadSettings();
            applyTheme();
            renderAll();

            alert("Backup imported successfully!");

        } catch {

            alert("Invalid backup file!");

        }

        e.target.value = "";

    };

    reader.readAsText(file);

});

// =========================================
// RENDER EVERYTHING
// =========================================

function renderAll() {

    renderDashboard();
    renderTasks();
    renderCalendar();
    renderNotes();
    renderAnalytics();
    renderAchievements();

    $("sessions").textContent =
        "Completed study sessions: " + data.sessions;

}

// =========================================
// INITIALIZE WEBSITE
// =========================================

function initialize() {

    data.tasks.forEach(t => {
        t.status = normalizeStatus(t.status);
    });

    applyTheme();

    loadSettings();

    setMode("study");

    renderAll();

    save();

}

initialize();

/* =========================================
   END OF SCRIPT
========================================= */