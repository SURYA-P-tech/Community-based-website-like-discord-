/*********************************
 * OPERATIONS.JS
 * - Reminders (cron-like)
 * - Notes / Previous QP fetch
 * - Website alert notification
 *********************************/

/***************
 * RESOURCES (READ-ONLY)
 ***************/
const resources = {
  notes: [
    {
      id: "n1",
      title: "Data Structures – Unit 3 Notes",
      subject: "Data Structures",
      semester: "3",
      url: "https://example.com/ds-unit3.pdf"
    }
  ],
  previousQPs: [
    {
      id: "p1",
      title: "DS End Semester – 2023",
      subject: "Data Structures",
      semester: "3",
      url: "https://example.com/ds-2023.pdf"
    }
  ]
};

/***************
 * REMINDERS
 ***************/
let reminders = JSON.parse(localStorage.getItem("reminders")) || [];

/***************
 * CREATE REMINDER
 ***************/
function createReminder() {
  openModal("Create Reminder", "Title | HH:MM (24hr)", input => {
    if (!input) return;

    const parts = input.split("|");
    if (parts.length !== 2) return;

    reminders.push({
      id: "rem-" + Date.now(),
      title: parts[0].trim(),
      channel: currentChannel, // ✅ FIXED
      time: parts[1].trim(),
      active: true,
      lastTriggered: null
    });

    localStorage.setItem("reminders", JSON.stringify(reminders));
  });
}

/***************
 * TIME HELPERS
 ***************/
function timeToMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/***************
 * CRON CHECK (FIXED)
 ***************/
function checkReminders() {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const today = now.toDateString();

  reminders.forEach(rem => {
    if (!rem.active) return;

    const reminderMinutes = timeToMinutes(rem.time);

    // ✅ ±1 minute tolerance
    if (Math.abs(reminderMinutes - currentMinutes) > 1) return;
    if (rem.lastTriggered === today) return;

    triggerReminder(rem);
    rem.lastTriggered = today;
  });

  localStorage.setItem("reminders", JSON.stringify(reminders));
}

/***************
 * TRIGGER REMINDER (FIXED)
 ***************/
function triggerReminder(rem) {
  const comm = communities[currentCommunity];
  if (!comm) return;

  const chat = comm.chats[rem.channel];
  if (!chat) return;

  chat.messages.push({
    user: "SYSTEM", // ✅ FIXED
    text: `⏰ Reminder: ${rem.title}`
  });

  openChannel(rem.channel);
  showAlert("⏰ Reminder Alert", rem.title);
}

/***************
 * ALERT POPUP
 ***************/
function showAlert(title, message) {
  document.getElementById("alertTitle").innerText = title;
  document.getElementById("alertMessage").innerText = message;
  document.getElementById("alertOverlay").style.display = "flex";
}

function closeAlert() {
  document.getElementById("alertOverlay").style.display = "none";
}

/***************
 * RESOURCE VIEW
 ***************/
function openResources(type) {
  const list = type === "notes" ? resources.notes : resources.previousQPs;
  const area = document.getElementById("messages");
  area.innerHTML = "";

  list.forEach(res => {
    const div = document.createElement("div");
    div.className = "resource-item";
    div.innerHTML = `
      <h4>${res.title}</h4>
      <p>${res.subject} | Sem ${res.semester}</p>
      <a href="${res.url}" target="_blank">📥 Open</a>
    `;
    area.appendChild(div);
  });
}

/***************
 * START CRON ENGINE
 ***************/
setInterval(checkReminders, 60000);
