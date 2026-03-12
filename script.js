/***********************
 * STORAGE
 ***********************/
function saveAppState() {
  localStorage.setItem("communities", JSON.stringify(communities));
  localStorage.setItem("profile", JSON.stringify(userProfile));
}

function loadAppState() {
  const c = localStorage.getItem("communities");
  const p = localStorage.getItem("profile");
  if (c) Object.assign(communities, JSON.parse(c));
  if (p) userProfile = JSON.parse(p);
}

/***********************
 * MODAL SYSTEM
 ***********************/
let modalCallback = null;

function openModal(title, placeholder, cb, hide = false) {
  document.getElementById("modalTitle").innerText = title;
  const input = document.getElementById("modalInput");
  input.value = "";
  input.placeholder = placeholder;
  input.style.display = hide ? "none" : "block";

  modalCallback = cb;
  document.getElementById("modalOverlay").style.display = "flex";

  if (!hide) setTimeout(() => input.focus(), 50);
  document.addEventListener("keydown", modalKeyHandler);
}

function closeModal() {
  document.getElementById("modalOverlay").style.display = "none";
  modalCallback = null;
  document.removeEventListener("keydown", modalKeyHandler);

  const oldInfo = document.querySelector(".about-info");
  if (oldInfo) oldInfo.remove();
}

function confirmModal() {
  if (typeof modalCallback === "function") {
    modalCallback(document.getElementById("modalInput").value);
  }
  closeModal();
}

function modalKeyHandler(e) {
  if (e.key === "Enter") {
    e.preventDefault();
    confirmModal();
  }
  if (e.key === "Escape") {
    e.preventDefault();
    closeModal();
  }
}

/***********************
 * DATA
 ***********************/
const communities = {
  default: {
    name: "Default Community",
    chats: {
      general: { members: ["Guest"], messages: [] }
    }
  }
};

const DEFAULT_TAGS = [
  "announcement",
  "grp-chat",
  "chat-bot",
  "team-formation",
  "questioning-and-answering"
];

let currentCommunity = "default";
let currentChannel = "general";
let selectedChannelForMenu = null;

let userProfile = { name: "Guest", status: "Online" };

/***********************
 * PROFILE (FIXED ✅)
 ***********************/
function editProfile() {
  const oldName = userProfile.name;

  openModal("Edit Username", "Enter username", newName => {
    if (!newName || newName === oldName) return;

    userProfile.name = newName;
    document.getElementById("username").innerText = newName;

    // 🔥 UPDATE NAME IN ALL MEMBERS LISTS
    Object.values(communities).forEach(comm => {
      Object.values(comm.chats).forEach(chat => {
        chat.members = chat.members.map(m =>
          m === oldName ? newName : m
        );
      });
    });

    saveAppState();
  });
}

function toggleStatusMenu() {
  const m = document.getElementById("statusMenu");
  m.style.display = m.style.display === "flex" ? "none" : "flex";
}

function setStatus(s) {
  userProfile.status = s;
  document.getElementById("statusText").innerText = s;
  document.getElementById("statusMenu").style.display = "none";
  saveAppState();
}

/***********************
 * SERVERS
 ***********************/
function renderServers() {
  const s = document.getElementById("servers");
  s.innerHTML = "";

  Object.entries(communities).forEach(([k, v]) => {
    const d = document.createElement("div");
    d.className = "server" + (k === currentCommunity ? " active" : "");
    d.textContent = v.name[0].toUpperCase();
    d.onclick = () => switchServer(k);
    s.appendChild(d);
  });

  const add = document.createElement("div");
  add.className = "server add";
  add.textContent = "+";
  add.onclick = addServer;
  s.appendChild(add);
}

function addServer() {
  openModal("Create Community", "Community name", name => {
    if (!name) return;

    const key = name.toLowerCase().replace(/\s+/g, "-");
    if (communities[key]) return;

    const chats = {};
    DEFAULT_TAGS.forEach(tag => {
      chats[tag] = { members: [userProfile.name], messages: [] };
    });

    communities[key] = { name, chats };
    currentCommunity = key;
    currentChannel = DEFAULT_TAGS[0];

    saveAppState();
    renderServers();
    renderChannels();
    openChannel(currentChannel);
  });
}

function switchServer(k) {
  currentCommunity = k;
  const channels = Object.keys(communities[k].chats);
  currentChannel = channels[0];

  document.getElementById("serverName").innerText = communities[k].name;
  renderServers();
  renderChannels();
  openChannel(currentChannel);
}

function deleteCommunity() {
  if (currentCommunity === "default") return;

  openModal("Delete Community?", "", () => {
    delete communities[currentCommunity];
    currentCommunity = "default";
    currentChannel = "general";
    saveAppState();
    renderServers();
    renderChannels();
    openChannel("general");
  }, true);
}

/***********************
 * CHANNELS
 ***********************/
function renderChannels() {
  const l = document.getElementById("channelList");
  l.innerHTML = "";

  Object.entries(communities[currentCommunity].chats).forEach(([c, d]) => {
    const div = document.createElement("div");
    div.className = "channel" + (c === currentChannel ? " active" : "");

    div.oncontextmenu = (e) => {
      e.preventDefault();
      openChannelMenu(e, c);
    };

    div.innerHTML = `
      <span class="channel-name" onclick="openChannel('${c}')"># ${c}</span>
      <div class="channel-actions">
        <span class="channel-count">${d.members.length}</span>
        <span class="channel-delete" onclick="deleteChannel('${c}')">🗑️</span>
      </div>
    `;
    l.appendChild(div);
  });
}

function addTag() {
  openModal("Create Channel", "Channel name", name => {
    if (!name) return;
    const k = name.toLowerCase().replace(/\s+/g, "-");
    if (communities[currentCommunity].chats[k]) return;

    communities[currentCommunity].chats[k] = {
      members: [userProfile.name],
      messages: []
    };

    saveAppState();
    renderChannels();
  });
}

function deleteChannel(channel) {
  openModal("Delete Channel?", "", () => {
    delete communities[currentCommunity].chats[channel];
    currentChannel = Object.keys(communities[currentCommunity].chats)[0];
    saveAppState();
    renderChannels();
    openChannel(currentChannel);
  }, true);
}

/***********************
 * CONTEXT MENU
 ***********************/
function openChannelMenu(e, channel) {
  selectedChannelForMenu = channel;
  const menu = document.getElementById("channelMenu");
  menu.style.display = "flex";
  menu.style.left = `${e.pageX}px`;
  menu.style.top = `${e.pageY}px`;
}

document.addEventListener("click", () => {
  document.getElementById("channelMenu").style.display = "none";
});

/***********************
 * RENAME CHANNEL
 ***********************/
function renameChannel() {
  const oldChannel = selectedChannelForMenu;
  if (!oldChannel) return;

  openModal("Rename Channel", "New channel name", newName => {
    if (!newName) return;

    const key = newName.toLowerCase().replace(/\s+/g, "-");
    const chats = communities[currentCommunity].chats;
    if (chats[key]) return;

    chats[key] = chats[oldChannel];
    delete chats[oldChannel];

    if (currentChannel === oldChannel) currentChannel = key;

    saveAppState();
    renderChannels();
    openChannel(currentChannel);
  });

  selectedChannelForMenu = null;
}

function deleteChannelFromMenu() {
  if (!selectedChannelForMenu) return;
  deleteChannel(selectedChannelForMenu);
  selectedChannelForMenu = null;
}

/***********************
 * ABOUT (ALREADY WORKS)
 ***********************/
function showAbout() {
  const community = communities[currentCommunity];
  const channel = community.chats[currentChannel];

  openModal("About", "", () => {}, true);

  const modal = document.querySelector(".modal");
  const info = document.createElement("div");
  info.className = "about-info";
  info.style.fontSize = "13px";
  info.style.lineHeight = "1.6";
  info.style.opacity = "0.9";
  info.style.marginBottom = "14px";

  const membersHTML = channel.members.map(m => `• ${m}`).join("<br>");

  info.innerHTML = `
    <strong>Community:</strong> ${community.name}<br>
    <strong>Channel:</strong> #${currentChannel}<br>
    <strong>Members (${channel.members.length}):</strong><br>
    <div style="margin-top:6px; padding-left:8px;">
      ${membersHTML}
    </div>
  `;

  modal.insertBefore(info, modal.querySelector(".modal-actions"));
}

/***********************
 * CHAT
 ***********************/
function openChannel(c) {
  currentChannel = c;
  document.getElementById("channel-name").innerText = "# " + c;
  renderChannels();
  renderMessages();
  updateMemberCount();
}

function sendMessage() {
  const i = document.getElementById("msgInput");
  if (!i.value.trim()) return;

  communities[currentCommunity].chats[currentChannel].messages.push({
    user: userProfile.name,
    text: i.value
  });

  i.value = "";
  saveAppState();
  renderMessages();
}

function renderMessages() {
  const b = document.getElementById("messages");
  b.replaceChildren();

  communities[currentCommunity].chats[currentChannel].messages.forEach(m => {
    const d = document.createElement("div");
    d.className = "message";
    d.textContent = `${m.user}: ${m.text}`;
    b.appendChild(d);
  });

  b.scrollTop = b.scrollHeight;
}

/***********************
 * GROUP MENU
 ***********************/
function toggleGroupMenu() {
  const d = document.getElementById("groupDropdown");
  d.style.display = d.style.display === "flex" ? "none" : "flex";
}

function addMember() {
  openModal("Add Member", "Member name", name => {
    if (!name) return;
    const g = communities[currentCommunity].chats[currentChannel];
    if (!g.members.includes(name)) {
      g.members.push(name);
      saveAppState();
      renderChannels();
      updateMemberCount();
    }
  });
}

function leaveGroup() {
  const g = communities[currentCommunity].chats[currentChannel];
  g.members = g.members.filter(m => m !== userProfile.name);
  saveAppState();
  renderChannels();
  updateMemberCount();
}

function updateMemberCount() {
  document.getElementById("memberCount").innerText =
    `online: ${communities[currentCommunity].chats[currentChannel].members.length}`;
}

/***********************
 * INIT
 ***********************/
loadAppState();
document.getElementById("username").innerText = userProfile.name;
document.getElementById("statusText").innerText = userProfile.status;

renderServers();
renderChannels();
openChannel(currentChannel);

/* Enter → send message */
const msgInput = document.getElementById("msgInput");
if (msgInput) {
  msgInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  });
}
