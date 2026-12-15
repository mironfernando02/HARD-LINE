import {
    auth,
    db,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    collection,
    doc,
    getDoc,
    setDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    getDocs,
    query,
    where,
    onSnapshot,
    writeBatch
} from "./firebase.js";

const COLLECTION_NAME = "personnel";
const HISTORY_COLLECTION = "leave_history";
const SETTINGS_COLLECTION = "app_settings";
const SETTINGS_DOC_ID = "drive_archive";
const DEFAULT_DRIVE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx3ZpCAqdHBvnfxq3wkMl8qRt6XWa1h_opTUuwoKjp8p4W7wvWWJPcZh8k5E94KYL_J0Q/exec";
const FIREBASE_RETENTION_DAYS = 60; // 2 Months in Firebase

const RANK_SENIORITY = [
    "ADM", "VADM", "RADM", "CMDE", "CAPT", "CDR", "LCDR", "LT", "SLT", "ASLT", "MID", "OCDT", "OC",
    "MCPO", "FCPO", "CPO", "PO", "LS", "AB", "OD", "REC"
];

const LEAVE_STATUSES = ["On Leave", "Days Leave", "Sick Leave", "Weekend Leave"];

// Cached DOM Elements
const dom = {
    authLoader: document.getElementById("authLoader"),
    loginScreen: document.getElementById("loginScreen"),
    loginForm: document.getElementById("loginForm"),
    loginEmail: document.getElementById("loginEmail"),
    loginPassword: document.getElementById("loginPassword"),
    loginError: document.getElementById("loginError"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),
    appContainer: document.getElementById("appContainer"),
    printRefDate: document.getElementById("printRefDate"),
    referenceDate: document.getElementById("referenceDate"),

    toggleMonthlyViewBtn: document.getElementById("toggleMonthlyViewBtn"),
    toggleMonthlyViewLabel: document.getElementById("toggleMonthlyViewLabel"),
    dashboardView: document.getElementById("dashboardView"),
    monthlyView: document.getElementById("monthlyView"),

    addLeaveBtn: document.getElementById("addLeaveBtn"),
    addPersonnelBtn: document.getElementById("addPersonnelBtn"),
    syncDriveBtn: document.getElementById("syncDriveBtn"),
    settingsBtn: document.getElementById("settingsBtn"),
    importCsvBtn: document.getElementById("importCsvBtn"),
    csvFileInput: document.getElementById("csvFileInput"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    printPdfBtn: document.getElementById("printPdfBtn"),
    logoutBtn: document.getElementById("logoutBtn"),

    travelAlertSection: document.getElementById("travelAlertSection"),
    travelingList: document.getElementById("travelingList"),

    statTotal: document.getElementById("statTotal"),
    statOnBoard: document.getElementById("statOnBoard"),
    statOnLeave: document.getElementById("statOnLeave"),
    statLeavePct: document.getElementById("statLeavePct"),
    statNormalLeave: document.getElementById("statNormalLeave"),
    statSickLeave: document.getElementById("statSickLeave"),
    statWeekendLeave: document.getElementById("statWeekendLeave"),
    statDaysLeave: document.getElementById("statDaysLeave"),
    statTempAttach: document.getElementById("statTempAttach"),
    statTravelingToday: document.getElementById("statTravelingToday"),
    statTravelCount: document.getElementById("statTravelCount"),
    statSickReportCount: document.getElementById("statSickReportCount"),
    statWeekendReportCount: document.getElementById("statWeekendReportCount"),
    statDaysReportCount: document.getElementById("statDaysReportCount"),

    cat0_10: document.getElementById("cat-0-10"),
    cat11_20: document.getElementById("cat-11-20"),
    cat21_30: document.getElementById("cat-21-30"),
    cat31_40: document.getElementById("cat-31-40"),
    cat40Plus: document.getElementById("cat-40+"),
    catMissing: document.getElementById("cat-missing"),
    missingDateBtn: document.getElementById("missingDateBtn"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    catCards: Array.from(document.querySelectorAll(".cat-card")),

    activeFilterBadge: document.getElementById("activeFilterBadge"),
    statusFilter: document.getElementById("statusFilter"),
    searchInput: document.getElementById("searchInput"),
    personnelTableBody: document.getElementById("personnelTableBody"),

    // Monthly View Elements
    mvPrevMonthBtn: document.getElementById("mvPrevMonthBtn"),
    mvMonthPicker: document.getElementById("mvMonthPicker"),
    mvNextMonthBtn: document.getElementById("mvNextMonthBtn"),
    mvTodayMonthBtn: document.getElementById("mvTodayMonthBtn"),
    mvTypeFilter: document.getElementById("mvTypeFilter"),
    mvSearchInput: document.getElementById("mvSearchInput"),
    mvSourceBadge: document.getElementById("mvSourceBadge"),
    mvTimelineHead: document.getElementById("mvTimelineHead"),
    mvTimelineBody: document.getElementById("mvTimelineBody"),

    // Quick-Edit Modal
    quickEditModal: document.getElementById("quickEditModal"),
    qeModalTitle: document.getElementById("qeModalTitle"),
    closeQeModalBtn: document.getElementById("closeQeModalBtn"),
    cancelQeBtn: document.getElementById("cancelQeBtn"),
    qeForm: document.getElementById("qeForm"),
    qeMode: document.getElementById("qeMode"),
    qePersonId: document.getElementById("qePersonId"),
    qeRecordId: document.getElementById("qeRecordId"),
    qeSource: document.getElementById("qeSource"),
    qePersonTitle: document.getElementById("qePersonTitle"),
    qeRecordSubtitle: document.getElementById("qeRecordSubtitle"),
    qeEntryType: document.getElementById("qeEntryType"),
    qeLeaveFields: document.getElementById("qeLeaveFields"),
    qeStartLabel: document.getElementById("qeStartLabel"),
    qeStartDate: document.getElementById("qeStartDate"),
    qeDaysInput: document.getElementById("qeDaysInput"),
    qeDraftFields: document.getElementById("qeDraftFields"),
    qeDraftBase: document.getElementById("qeDraftBase"),
    qeDraftStart: document.getElementById("qeDraftStart"),
    qeDraftEnd: document.getElementById("qeDraftEnd"),
    qePreviewBox: document.getElementById("qePreviewBox"),
    qePrevHome: document.getElementById("qePrevHome"),
    qePrevEnd: document.getElementById("qePrevEnd"),
    qePrevShip: document.getElementById("qePrevShip"),
    qeQuickExtendBar: document.getElementById("qeQuickExtendBar"),
    qeExtendBtns: Array.from(document.querySelectorAll("#qeQuickExtendBar button[data-extend]")),
    qeDeleteBtn: document.getElementById("qeDeleteBtn"),
    qeEndDraftBtn: document.getElementById("qeEndDraftBtn"),
    saveQeBtn: document.getElementById("saveQeBtn"),

    // Settings Modal
    settingsModal: document.getElementById("settingsModal"),
    closeSettingsModalBtn: document.getElementById("closeSettingsModalBtn"),
    cancelSettingsBtn: document.getElementById("cancelSettingsBtn"),
    settingsForm: document.getElementById("settingsForm"),
    driveScriptUrlInput: document.getElementById("driveScriptUrlInput"),
    testDriveUrlBtn: document.getElementById("testDriveUrlBtn"),
    runArchiveNowBtn: document.getElementById("runArchiveNowBtn"),
    settingsStatusMsg: document.getElementById("settingsStatusMsg"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),

    // Leave Modal
    leaveModal: document.getElementById("leaveModal"),
    leaveModalTitle: document.getElementById("leaveModalTitle"),
    closeLeaveModalBtn: document.getElementById("closeLeaveModalBtn"),
    cancelLeaveBtn: document.getElementById("cancelLeaveBtn"),
    leaveForm: document.getElementById("leaveForm"),
    leavePersonSelect: document.getElementById("leavePersonSelect"),
    leaveOverlapWarning: document.getElementById("leaveOverlapWarning"),
    leaveExtendBanner: document.getElementById("leaveExtendBanner"),
    leaveTypeSelect: document.getElementById("leaveTypeSelect"),
    calcLeaveStartLabel: document.getElementById("calcLeaveStartLabel"),
    calcLeaveStart: document.getElementById("calcLeaveStart"),
    calcLeaveDaysLabel: document.getElementById("calcLeaveDaysLabel"),
    calcLeaveDays: document.getElementById("calcLeaveDays"),
    previewTravelHomeRow: document.getElementById("previewTravelHomeRow"),
    previewTravelHomeLabel: document.getElementById("previewTravelHomeLabel"),
    previewTravelHome: document.getElementById("previewTravelHome"),
    previewLeaveEndLabel: document.getElementById("previewLeaveEndLabel"),
    previewLastLeaveDay: document.getElementById("previewLastLeaveDay"),
    previewTravelShipLabel: document.getElementById("previewTravelShipLabel"),
    previewTravelShip: document.getElementById("previewTravelShip"),
    previewLeaveNote: document.getElementById("previewLeaveNote"),
    saveLeaveBtn: document.getElementById("saveLeaveBtn"),

    // Person Modal
    personModal: document.getElementById("personModal"),
    modalTitle: document.getElementById("modalTitle"),
    closePersonModalBtn: document.getElementById("closePersonModalBtn"),
    cancelPersonBtn: document.getElementById("cancelPersonBtn"),
    personForm: document.getElementById("personForm"),
    docId: document.getElementById("docId"),
    preLeaveStatusInput: document.getElementById("preLeaveStatusInput"),
    officialNo: document.getElementById("officialNo"),
    rank: document.getElementById("rank"),
    fullName: document.getElementById("fullName"),
    status: document.getElementById("status"),
    leaveFields: document.getElementById("leaveFields"),
    leaveGridContainer: document.getElementById("leaveGridContainer"),
    travelHomeFieldWrap: document.getElementById("travelHomeFieldWrap"),
    travelHomeDate: document.getElementById("travelHomeDate"),
    editLeaveStartLabel: document.getElementById("editLeaveStartLabel"),
    leaveStartDate: document.getElementById("leaveStartDate"),
    leaveDaysInput: document.getElementById("leaveDaysInput"),
    travelShipFieldWrap: document.getElementById("travelShipFieldWrap"),
    travelingDate: document.getElementById("travelingDate"),
    nonTravelPreviewWrap: document.getElementById("nonTravelPreviewWrap"),
    editNonTravelDepartRow: document.getElementById("editNonTravelDepartRow"),
    editNonTravelDepart: document.getElementById("editNonTravelDepart"),
    editNonTravelEndLabel: document.getElementById("editNonTravelEndLabel"),
    editNonTravelEndDate: document.getElementById("editNonTravelEndDate"),
    editNonTravelReportLabel: document.getElementById("editNonTravelReportLabel"),
    editNonTravelReportDate: document.getElementById("editNonTravelReportDate"),
    editWeekendDeductBadge: document.getElementById("editWeekendDeductBadge"),
    attachFields: document.getElementById("attachFields"),
    attachedBase: document.getElementById("attachedBase"),
    attachDate: document.getElementById("attachDate"),
    onBoardFields: document.getElementById("onBoardFields"),
    lastReturnedDate: document.getElementById("lastReturnedDate"),
    weekendDeductionDays: document.getElementById("weekendDeductionDays"),
    savePersonBtn: document.getElementById("savePersonBtn")
};

// App State
let personnelData = [];
let firebaseHistoryData = [];
let driveArchiveCache = {}; // { "YYYY-MM": [records...] }
let driveScriptUrl = DEFAULT_DRIVE_SCRIPT_URL;
let enrichedCache = [];
let currentDayCategoryFilter = "ALL";
let isMonthlyViewActive = false;
let unsubscribeFirestore = null;
let unsubscribeHistory = null;
let midnightCheckTimer = null;
let isExtendSickMode = false;
let isReconcilingAutoUpdates = false;
let isArchivingOldRecords = false;
let lastKnownTodayStr = "";

// =========================================
// Sync Status Indicator
// =========================================
function setSyncIndicator(state, note = "") {
    if (!dom.syncDriveBtn) return;
    dom.syncDriveBtn.classList.toggle("is-syncing", state === "syncing");
    if (state === "syncing") {
        dom.syncDriveBtn.title = note || "Syncing with Firebase & Drive Archive...";
    } else if (state === "offline") {
        dom.syncDriveBtn.title = note || "Offline / Weak Signal — Saved locally, will auto-sync when online";
    } else {
        const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        dom.syncDriveBtn.title = note || `Cloud & Archive Synced (${timeStr})`;
    }
}

// =========================================
// Settings & Google Drive Archive Helpers
// =========================================
async function loadDriveArchiveSettings() {
    try {
        const snap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID));
        if (snap.exists() && snap.data().scriptUrl) {
            driveScriptUrl = snap.data().scriptUrl.trim();
        } else {
            driveScriptUrl = DEFAULT_DRIVE_SCRIPT_URL;
            await setDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID), {
                scriptUrl: DEFAULT_DRIVE_SCRIPT_URL,
                updatedAt: new Date().toISOString()
            });
        }
    } catch (err) {
        console.warn("Could not load Drive archive settings:", err);
        driveScriptUrl = DEFAULT_DRIVE_SCRIPT_URL;
    }
    if (dom.driveScriptUrlInput) {
        dom.driveScriptUrlInput.value = driveScriptUrl;
    }
}

async function postToDriveArchive(payload) {
    if (!driveScriptUrl) return { ok: false, error: "Drive Script URL not configured" };
    const resp = await fetch(driveScriptUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
    });
    return await resp.json();
}

async function fetchMonthFromDriveArchive(monthStr, forceRefresh = false) {
    if (!driveScriptUrl || !monthStr) return [];
    if (!forceRefresh && driveArchiveCache[monthStr]) {
        return driveArchiveCache[monthStr];
    }
    try {
        const url = `${driveScriptUrl}?action=list&month=${encodeURIComponent(monthStr)}`;
        const resp = await fetch(url);
        const data = await resp.json();
        if (data && data.ok && Array.isArray(data.records)) {
            driveArchiveCache[monthStr] = data.records;
            return data.records;
        }
    } catch (err) {
        console.warn("Drive Archive Fetch Error:", err);
    }
    return [];
}

// =========================================
// History Recording & 2-Month Firebase -> 24-Month Drive Archiver
// =========================================
function buildHistoryEntryFromPerson(p, overrideType = "", overrideEndDate = "") {
    const type = overrideType || (isLeaveStatus(p.status) ? p.status : (p.scheduledLeaveType || p.status));
    if (!type || type === "On Board") return null;

    if (type === "Temp Attached") {
        const start = p.attachDate || getLocalTodayStr();
        const end = overrideEndDate || getLocalTodayStr();
        return {
            personId: p.id,
            officialNo: (p.officialNo || "").toUpperCase(),
            rank: (p.rank || "").toUpperCase(),
            fullName: (p.fullName || "").toUpperCase(),
            type: "Temp Attached",
            attachedBase: (p.attachedBase || "").toUpperCase(),
            startDate: start,
            endDate: end,
            days: Math.max(1, (getDaysDifference(start, end) ?? 0) + 1),
            travelHomeDate: "",
            travelShipDate: "",
            archivedAt: new Date().toISOString()
        };
    }

    const tempP = { ...p, status: type };
    const start = tempP.leaveStartDate || "";
    const end = overrideEndDate || getLeaveEndDate(tempP) || start;
    if (!start) return null;

    const isTravel = isTravelLeaveStatus(type);
    return {
        personId: p.id,
        officialNo: (p.officialNo || "").toUpperCase(),
        rank: (p.rank || "").toUpperCase(),
        fullName: (p.fullName || "").toUpperCase(),
        type,
        attachedBase: "",
        startDate: start,
        endDate: end,
        days: type === "Days Leave" ? 1 : (parseInt(tempP.leaveDays, 10) || 1),
        travelHomeDate: isTravel ? getTravelHomeDate(tempP) : "",
        travelShipDate: isTravel ? getTravelShipDate(tempP) : "",
        archivedAt: new Date().toISOString()
    };
}

async function saveHistoryEntryToFirestore(entry) {
    if (!entry || !entry.startDate) return;
    try {
        await addDoc(collection(db, HISTORY_COLLECTION), entry);
    } catch (err) {
        console.warn("Failed to record leave history:", err);
    }
}

async function archiveOldHistoryToDrive(manualTrigger = false) {
    if (isArchivingOldRecords || !auth.currentUser || !driveScriptUrl) return { moved: 0 };
    if (!navigator.onLine) return { moved: 0 };

    const cutoffStr = addDaysToDateStr(getLocalTodayStr(), -FIREBASE_RETENTION_DAYS);
    const oldRecords = firebaseHistoryData.filter(h => {
        const compareDate = h.travelShipDate || h.endDate || h.startDate || "";
        return compareDate && compareDate < cutoffStr;
    });

    if (oldRecords.length === 0) return { moved: 0 };

    isArchivingOldRecords = true;
    setSyncIndicator("syncing", "Archiving 2+ month old history to Google Drive...");
    try {
        const res = await postToDriveArchive({
            action: "archive",
            records: oldRecords
        });

        if (res && res.ok) {
            const CHUNK_SIZE = 450;
            for (let i = 0; i < oldRecords.length; i += CHUNK_SIZE) {
                const batch = writeBatch(db);
                const chunk = oldRecords.slice(i, i + CHUNK_SIZE);
                for (const rec of chunk) {
                    batch.delete(doc(db, HISTORY_COLLECTION, rec.id));
                }
                await batch.commit();
            }
            driveArchiveCache = {}; // Clear month cache so fresh Drive data loads
            return { moved: oldRecords.length };
        }
    } catch (err) {
        console.warn("Archive to Google Drive failed:", err);
        if (manualTrigger) throw err;
    } finally {
        isArchivingOldRecords = false;
        setSyncIndicator("synced");
    }
    return { moved: 0 };
}

// =========================================
// Firebase Realtime Listeners & Auto-Reconcile
// =========================================
function startFirestoreRealtimeSync() {
    stopFirestoreRealtimeSync();
    setSyncIndicator("syncing");
    lastKnownTodayStr = getLocalTodayStr();

    loadDriveArchiveSettings();

    const colRef = collection(db, COLLECTION_NAME);
    unsubscribeFirestore = onSnapshot(
        colRef,
        { includeMetadataChanges: true },
        (snapshot) => {
            const records = [];
            snapshot.forEach((docSnap) => {
                records.push({ id: docSnap.id, ...docSnap.data() });
            });

            personnelData = sortPersonnelList(records);
            recomputeAndRender();
            if (isMonthlyViewActive) {
                renderMonthlyTimeline();
            }

            if (snapshot.metadata.fromCache && !navigator.onLine) {
                setSyncIndicator("offline");
            } else if (snapshot.metadata.hasPendingWrites) {
                setSyncIndicator("syncing", "Saving pending offline changes to cloud...");
            } else {
                setSyncIndicator("synced");
            }

            reconcileAutoTransitionsToFirestore();
        },
        (error) => {
            console.error("Firestore Realtime Sync Error:", error);
            setSyncIndicator("offline", `Sync error: ${error.message}`);
            if (personnelData.length === 0) {
                dom.personnelTableBody.innerHTML = `<tr><td colspan="8" class="empty-row t-rose">Database connection error: ${escapeHtml(error.message)}</td></tr>`;
            }
        }
    );

    // Listen to Last 2 Months Leave/Draft History in Firebase
    const histRef = collection(db, HISTORY_COLLECTION);
    unsubscribeHistory = onSnapshot(histRef, (snapshot) => {
        const list = [];
        snapshot.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...docSnap.data() });
        });
        firebaseHistoryData = list;
        if (isMonthlyViewActive) {
            renderMonthlyTimeline();
        }
        archiveOldHistoryToDrive(false);
    });

    document.addEventListener("visibilitychange", handleVisibilityCheck);
    window.addEventListener("online", handleOnlineCheck);
    midnightCheckTimer = setInterval(() => {
        const currentToday = getLocalTodayStr();
        if (currentToday !== lastKnownTodayStr) {
            if (dom.referenceDate.value === lastKnownTodayStr) {
                dom.referenceDate.value = currentToday;
            }
            lastKnownTodayStr = currentToday;
            recomputeAndRender();
            if (isMonthlyViewActive) renderMonthlyTimeline();
        }
        reconcileAutoTransitionsToFirestore();
    }, 60000);
}

function stopFirestoreRealtimeSync() {
    if (unsubscribeFirestore) {
        unsubscribeFirestore();
        unsubscribeFirestore = null;
    }
    if (unsubscribeHistory) {
        unsubscribeHistory();
        unsubscribeHistory = null;
    }
    document.removeEventListener("visibilitychange", handleVisibilityCheck);
    window.removeEventListener("online", handleOnlineCheck);
    if (midnightCheckTimer) {
        clearInterval(midnightCheckTimer);
        midnightCheckTimer = null;
    }
}

function handleVisibilityCheck() {
    if (document.visibilityState === "visible" && auth.currentUser) {
        recomputeAndRender();
        if (isMonthlyViewActive) renderMonthlyTimeline();
        reconcileAutoTransitionsToFirestore();
    }
}

function handleOnlineCheck() {
    if (auth.currentUser) {
        setSyncIndicator("syncing");
        reconcileAutoTransitionsToFirestore();
        archiveOldHistoryToDrive(false);
    }
}

async function reconcileAutoTransitionsToFirestore() {
    if (isReconcilingAutoUpdates || !auth.currentUser || personnelData.length === 0) return;

    const todayStr = getLocalTodayStr();
    const updatesToPush = [];
    const historyToSave = [];

    for (const p of personnelData) {
        const state = getEffectiveState(p, todayStr);

        // 1. Scheduled Leave Started -> Switch to Leave Status
        if (!isLeaveStatus(p.status) && p.scheduledLeaveType && isLeaveStatus(state.effStatus)) {
            updatesToPush.push({
                id: p.id,
                data: {
                    status: state.effStatus,
                    scheduledLeaveType: ""
                }
            });
            continue;
        }

        // 2. Leave Ended + 1 Day -> Auto Return & Save Completed Leave to History
        if (isLeaveStatus(p.status) && state.isAutoReturned) {
            const histEntry = buildHistoryEntryFromPerson(p, p.status, state.leaveEnd);
            if (histEntry) historyToSave.push(histEntry);

            const restoredStatus = p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board";
            const payload = {
                status: restoredStatus,
                lastReturnedDate: state.effLastReturned || p.lastReturnedDate || "",
                weekendDeductionDays: state.effDeduction,
                travelHomeDate: "",
                leaveStartDate: "",
                leaveDays: "",
                travelingDate: "",
                preLeaveStatus: "",
                scheduledLeaveType: ""
            };

            if (restoredStatus !== "Temp Attached") {
                payload.attachedBase = "";
                payload.attachDate = "";
            }

            updatesToPush.push({ id: p.id, data: payload });
        }
    }

    if (updatesToPush.length === 0) return;

    
    isReconcilingAutoUpdates = true;
    try {
        // මුලින්ම History records ටික Firestore එකට save කරන්න (Monthly View එකෙන් අතුරුදහන් නොවෙන්න)
        for (const h of historyToSave) {
            await saveHistoryEntryToFirestore(h);
        }

        const CHUNK_SIZE = 450;
        for (let i = 0; i < updatesToPush.length; i += CHUNK_SIZE) {
            const batch = writeBatch(db);
            const chunk = updatesToPush.slice(i, i + CHUNK_SIZE);
            for (const item of chunk) {
                batch.update(doc(db, COLLECTION_NAME, item.id), item.data);
            }
            await batch.commit();
        }
    } catch (err) {
        console.warn("Auto-reconcile to Firestore failed:", err);
    } finally {
        isReconcilingAutoUpdates = false;
    }
}
// =========================================
// Helper Functions
// =========================================
function svgIcon(name, extraClass = "svg-sm") {
    return `<svg class="svg-icon ${extraClass}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
}

function isLeaveStatus(st) {
    return LEAVE_STATUSES.includes(st);
}

function isTravelLeaveStatus(st) {
    return st === "On Leave" || st === "Days Leave";
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getLocalTodayStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getLocalCurrentMonthStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getActiveRefDate() {
    if (!dom.referenceDate.value) {
        dom.referenceDate.value = getLocalTodayStr();
    }
    return dom.referenceDate.value;
}

function addDaysToDateStr(dateStr, daysToAdd) {
    if (!dateStr || isNaN(daysToAdd)) return "";
    const parts = String(dateStr).split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return "";
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + Number(daysToAdd)));
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function getDaysDifference(startDateStr, endDateStr) {
    if (!startDateStr || !endDateStr) return null;
    const s = String(startDateStr).split("-").map(Number);
    const e = String(endDateStr).split("-").map(Number);
    if (s.length !== 3 || e.length !== 3 || s.some(isNaN) || e.some(isNaN)) return null;
    return Math.floor((Date.UTC(e[0], e[1] - 1, e[2]) - Date.UTC(s[0], s[1] - 1, s[2])) / (1000 * 60 * 60 * 24));
}

function getNumericOfficialNo(offNo) {
    if (!offNo) return Number.MAX_SAFE_INTEGER;
    const digits = String(offNo).replace(/\D/g, "");
    return digits ? parseInt(digits, 10) : Number.MAX_SAFE_INTEGER;
}

function sortPersonnelList(list) {
    return [...list].sort((a, b) => {
        const idxA = RANK_SENIORITY.indexOf((a.rank || "").toUpperCase());
        const idxB = RANK_SENIORITY.indexOf((b.rank || "").toUpperCase());
        const orderA = idxA === -1 ? 999 : idxA;
        const orderB = idxB === -1 ? 999 : idxB;
        if (orderA !== orderB) return orderA - orderB;

        const numA = getNumericOfficialNo(a.officialNo);
        const numB = getNumericOfficialNo(b.officialNo);
        if (numA !== numB) return numA - numB;

        return (a.fullName || "").toUpperCase().localeCompare((b.fullName || "").toUpperCase());
    });
}

function getLeaveEndDate(p) {
    const days = p.status === "Days Leave" ? 1 : parseInt(p.leaveDays, 10);
    if (p.leaveStartDate && !isNaN(days) && days >= 1) {
        return addDaysToDateStr(p.leaveStartDate, days - 1);
    }
    if (p.travelingDate) return addDaysToDateStr(p.travelingDate, -1);
    return "";
}

function getTravelHomeDate(p) {
    if (!isTravelLeaveStatus(p.status)) return "";
    if (p.travelHomeDate) return p.travelHomeDate;
    if (p.leaveStartDate) return addDaysToDateStr(p.leaveStartDate, -1);
    return "";
}

function getTravelShipDate(p) {
    if (!isTravelLeaveStatus(p.status)) return "";
    if (p.travelingDate) return p.travelingDate;
    const days = p.status === "Days Leave" ? 1 : parseInt(p.leaveDays, 10);
    if (p.leaveStartDate && !isNaN(days) && days >= 1) {
        return addDaysToDateStr(p.leaveStartDate, days);
    }
    return "";
}

function getNonTravelReturnDate(p) {
    const days = parseInt(p.leaveDays, 10);
    if (p.leaveStartDate && !isNaN(days) && days >= 1) {
        return addDaysToDateStr(p.leaveStartDate, days);
    }
    return "";
}

function getWeekendDepartDate(p) {
    if (p.status !== "Weekend Leave" || !p.leaveStartDate) return "";
    return addDaysToDateStr(p.leaveStartDate, -1);
}

function getStoredDeduction(p) {
    const val = parseInt(p.weekendDeductionDays, 10);
    return !isNaN(val) && val > 0 ? val : 0;
}

// =========================================
// Unified Leave State Engine
// =========================================
function getEffectiveState(p, refDate) {
    let effStatus = p.status || "On Board";
    let effLastReturned = p.lastReturnedDate || "";
    let effDeduction = getStoredDeduction(p);
    let isScheduledLeave = false;
    let scheduledLeaveType = "";
    let isAutoReturned = false;
    let isSickReportToday = false;
    let isWeekendReportToday = false;

    const targetLeaveType = isLeaveStatus(p.status) ? p.status : (p.scheduledLeaveType || "");
    const isPreScheduledRecord = !isLeaveStatus(p.status) && isLeaveStatus(targetLeaveType);
    const tempP = isPreScheduledRecord ? { ...p, status: targetLeaveType } : p;

    const travelHome = getTravelHomeDate(tempP);
    const leaveEnd = getLeaveEndDate(tempP);
    const travelShip = getTravelShipDate(tempP);
    const sickReturnDate = targetLeaveType === "Sick Leave" ? getNonTravelReturnDate(tempP) : "";
    const weekendReturnDate = targetLeaveType === "Weekend Leave" ? getNonTravelReturnDate(tempP) : "";
    const weekendDepartDate = getWeekendDepartDate(tempP);
    const leaveDaysNum = parseInt(tempP.leaveDays, 10) || 0;

    if (targetLeaveType === "On Leave") {
        if (travelHome && refDate < travelHome) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            isScheduledLeave = true;
            scheduledLeaveType = "On Leave";
        } else if (travelShip && refDate > travelShip) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            effLastReturned = leaveEnd || p.lastReturnedDate || "";
            effDeduction = 0;
            isAutoReturned = true;
        } else if (isPreScheduledRecord) {
            effStatus = "On Leave";
        }
    } else if (targetLeaveType === "Days Leave") {
        if (travelHome && refDate < travelHome) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            isScheduledLeave = true;
            scheduledLeaveType = "Days Leave";
        } else if (travelShip && refDate > travelShip) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            effLastReturned = p.lastReturnedDate || "";
            effDeduction += 1;
            isAutoReturned = true;
        } else if (isPreScheduledRecord) {
            effStatus = "Days Leave";
        }
    } else if (targetLeaveType === "Sick Leave") {
        if (tempP.leaveStartDate && refDate < tempP.leaveStartDate) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            isScheduledLeave = true;
            scheduledLeaveType = "Sick Leave";
        } else if (leaveEnd && refDate > leaveEnd) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            effLastReturned = p.lastReturnedDate || "";
            isAutoReturned = true;
            if (sickReturnDate && refDate === sickReturnDate) {
                isSickReportToday = true;
            }
        } else if (isPreScheduledRecord) {
            effStatus = "Sick Leave";
        }
    } else if (targetLeaveType === "Weekend Leave") {
        if (tempP.leaveStartDate && refDate < tempP.leaveStartDate) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            isScheduledLeave = true;
            scheduledLeaveType = "Weekend Leave";
        } else if (leaveEnd && refDate > leaveEnd) {
            effStatus = isPreScheduledRecord ? (p.status || "On Board") : (p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board");
            effLastReturned = p.lastReturnedDate || "";
            if (leaveDaysNum >= 3) {
                effDeduction += 1;
            }
            isAutoReturned = true;
            if (weekendReturnDate && refDate === weekendReturnDate) {
                isWeekendReportToday = true;
            }
        } else if (isPreScheduledRecord) {
            effStatus = "Weekend Leave";
        }
    }

    return {
        effStatus,
        effLastReturned,
        effDeduction,
        travelHome,
        leaveEnd,
        travelShip,
        sickReturnDate,
        weekendReturnDate,
        weekendDepartDate,
        isScheduledLeave,
        scheduledLeaveType,
        isAutoReturned,
        isSickReportToday,
        isWeekendReportToday
    };
}

// =========================================
// Dashboard Rendering
// =========================================
function updateFilterUI() {
    dom.activeFilterBadge.textContent = currentDayCategoryFilter === "ALL"
        ? "ALL"
        : (currentDayCategoryFilter === "MISSING" ? "MISSING DATE" : `DAYS: ${currentDayCategoryFilter}`);

    dom.catCards.forEach(card => {
        card.classList.toggle("is-active", card.dataset.category === currentDayCategoryFilter);
    });
}

function recomputeAndRender() {
    const refDate = getActiveRefDate();
    dom.printRefDate.textContent = refDate;

    const total = personnelData.length;
    let onBoardCount = 0;
    let normalLeaveCount = 0;
    let sickLeaveCount = 0;
    let weekendLeaveCount = 0;
    let daysLeaveCount = 0;
    let tempAttachCount = 0;
    let travelTodayCount = 0;
    let sickReportTodayCount = 0;
    let weekendReportTodayCount = 0;
    let daysReportTodayCount = 0;
    const returningTodayList = [];
    const cats = { "0-10": 0, "11-20": 0, "21-30": 0, "31-40": 0, "40+": 0, "MISSING": 0 };

    enrichedCache = personnelData.map(p => {
        const offNo = (p.officialNo || "").toUpperCase();
        const rank = (p.rank || "").toUpperCase();
        const fullName = (p.fullName || "").toUpperCase();
        const attachedBase = (p.attachedBase || "").toUpperCase();

        const state = getEffectiveState(p, refDate);
        const {
            effStatus, effLastReturned, effDeduction, leaveEnd, travelShip,
            sickReturnDate, weekendReturnDate, isSickReportToday, isWeekendReportToday
        } = state;

        if (effStatus === "On Board") onBoardCount++;
        else if (effStatus === "On Leave") normalLeaveCount++;
        else if (effStatus === "Sick Leave") sickLeaveCount++;
        else if (effStatus === "Weekend Leave") weekendLeaveCount++;
        else if (effStatus === "Days Leave") daysLeaveCount++;
        else if (effStatus === "Temp Attached") tempAttachCount++;

        if (effStatus === "On Leave" && travelShip === refDate) {
            travelTodayCount++;
            returningTodayList.push({
                id: p.id,
                preLeaveStatus: p.preLeaveStatus,
                officialNo: offNo,
                rank,
                fullName,
                leaveEnd,
                returnType: "NORMAL_TRAVEL"
            });
        }

        if (effStatus === "Days Leave" && travelShip === refDate) {
            daysReportTodayCount++;
            returningTodayList.push({
                id: p.id,
                preLeaveStatus: p.preLeaveStatus,
                officialNo: offNo,
                rank,
                fullName,
                leaveEnd,
                returnType: "DAYS_TRAVEL"
            });
        }

        if (isSickReportToday) {
            sickReportTodayCount++;
            returningTodayList.push({
                id: p.id,
                officialNo: offNo,
                rank,
                fullName,
                leaveEnd,
                sickReturnDate,
                returnType: "SICK_REPORT"
            });
        }

        if (isWeekendReportToday) {
            weekendReportTodayCount++;
            returningTodayList.push({
                id: p.id,
                officialNo: offNo,
                rank,
                fullName,
                leaveEnd,
                weekendReturnDate,
                weekendDays: parseInt(p.leaveDays, 10) || 0,
                returnType: "WEEKEND_REPORT"
            });
        }

        let daysSinceLeave = null;
        let dayCategory = null;
        if (effStatus === "On Board" || effStatus === "Temp Attached") {
            if (effLastReturned) {
                const rawDays = getDaysDifference(effLastReturned, refDate);
                if (rawDays !== null && rawDays >= 0) {
                    daysSinceLeave = Math.max(0, rawDays - effDeduction);
                    if (daysSinceLeave <= 10) { cats["0-10"]++; dayCategory = "0-10"; }
                    else if (daysSinceLeave <= 20) { cats["11-20"]++; dayCategory = "11-20"; }
                    else if (daysSinceLeave <= 30) { cats["21-30"]++; dayCategory = "21-30"; }
                    else if (daysSinceLeave <= 40) { cats["31-40"]++; dayCategory = "31-40"; }
                    else { cats["40+"]++; dayCategory = "40+"; }
                }
            } else {
                cats["MISSING"]++;
                dayCategory = "MISSING";
            }
        }

        return { p, offNo, rank, fullName, attachedBase, state, daysSinceLeave, dayCategory };
    });

    if (currentDayCategoryFilter === "MISSING" && cats["MISSING"] === 0) {
        currentDayCategoryFilter = "ALL";
    }

    const totalOnLeave = normalLeaveCount + sickLeaveCount + weekendLeaveCount + daysLeaveCount;
    dom.statTotal.textContent = total;
    dom.statOnBoard.textContent = onBoardCount;
    dom.statOnLeave.textContent = totalOnLeave;
    dom.statNormalLeave.textContent = normalLeaveCount;
    dom.statSickLeave.textContent = sickLeaveCount;
    dom.statWeekendLeave.textContent = weekendLeaveCount;
    dom.statDaysLeave.textContent = daysLeaveCount;
    dom.statLeavePct.textContent = `${total > 0 ? ((totalOnLeave / total) * 100).toFixed(1) : 0}%`;
    dom.statTempAttach.textContent = tempAttachCount;
    dom.statTravelingToday.textContent = returningTodayList.length;
    dom.statTravelCount.textContent = travelTodayCount;
    dom.statSickReportCount.textContent = sickReportTodayCount;
    dom.statWeekendReportCount.textContent = weekendReportTodayCount;
    dom.statDaysReportCount.textContent = daysReportTodayCount;

    dom.cat0_10.textContent = cats["0-10"];
    dom.cat11_20.textContent = cats["11-20"];
    dom.cat21_30.textContent = cats["21-30"];
    dom.cat31_40.textContent = cats["31-40"];
    dom.cat40Plus.textContent = cats["40+"];
    dom.catMissing.textContent = cats["MISSING"];
    dom.missingDateBtn.classList.toggle("hidden", cats["MISSING"] === 0);

    if (returningTodayList.length > 0) {
        dom.travelAlertSection.classList.remove("hidden");
        dom.travelingList.innerHTML = returningTodayList.map(item => {
            if (item.returnType === "SICK_REPORT") {
                return `
                    <div class="alert-item alert-item--cyan">
                        <div>
                            <span class="alert-tag alert-tag--cyan">${svgIcon("medical")} Sick Leave &bull; Report Today</span>
                            <p class="alert-name">${escapeHtml(item.rank)} ${escapeHtml(item.fullName)}</p>
                            <p class="alert-offno">${escapeHtml(item.officialNo)}</p>
                        </div>
                        <div class="alert-actions no-print">
                            <button type="button" data-action="confirm-sick" data-id="${escapeHtml(item.id)}" class="btn btn-xs btn-success">Confirm Reported</button>
                            <button type="button" data-action="extend-sick" data-id="${escapeHtml(item.id)}" class="btn btn-xs btn-cyan">Extend Sick</button>
                        </div>
                    </div>
                `;
            }
            if (item.returnType === "WEEKEND_REPORT") {
                const deductNote = item.weekendDays >= 3
                    ? `<p class="alert-note">${item.weekendDays}D Weekend (-1 Day Deducted)</p>`
                    : "";
                return `
                    <div class="alert-item alert-item--orange">
                        <div>
                            <span class="alert-tag alert-tag--orange">${svgIcon("calendar")} Weekend Leave &bull; Report by 0730</span>
                            <p class="alert-name">${escapeHtml(item.rank)} ${escapeHtml(item.fullName)}</p>
                            <p class="alert-offno">${escapeHtml(item.officialNo)}</p>
                            ${deductNote}
                        </div>
                        <div class="alert-actions no-print">
                            <button type="button" data-action="confirm-weekend" data-id="${escapeHtml(item.id)}" class="btn btn-xs btn-success">Confirm Reported</button>
                        </div>
                    </div>
                `;
            }
            if (item.returnType === "DAYS_TRAVEL") {
                const returnBtnLabel = item.preLeaveStatus === "Temp Attached" ? "Mark Returned" : "Mark On Board";
                return `
                    <div class="alert-item alert-item--indigo">
                        <div>
                            <span class="alert-tag alert-tag--indigo">${svgIcon("calendar")} Days Leave &bull; Traveling to Ship</span>
                            <p class="alert-name">${escapeHtml(item.rank)} ${escapeHtml(item.fullName)}</p>
                            <p class="alert-offno">${escapeHtml(item.officialNo)}</p>
                            <p class="alert-note t-indigo-soft">1D Leave (-1 Day Deducted on Return)</p>
                        </div>
                        <div class="alert-actions no-print">
                            <button type="button" data-action="mark-days-returned" data-id="${escapeHtml(item.id)}" class="btn btn-xs btn-success">${returnBtnLabel}</button>
                        </div>
                    </div>
                `;
            }
            const returnBtnLabel = item.preLeaveStatus === "Temp Attached" ? "Mark Returned" : "Mark On Board";
            return `
                <div class="alert-item">
                    <div>
                        <span class="alert-tag alert-tag--amber">${svgIcon("route")} Traveling to Ship</span>
                        <p class="alert-name">${escapeHtml(item.rank)} ${escapeHtml(item.fullName)}</p>
                        <p class="alert-offno">${escapeHtml(item.officialNo)}</p>
                    </div>
                    <div class="alert-actions no-print">
                        <button type="button" data-action="mark-returned" data-id="${escapeHtml(item.id)}" data-leave-end="${escapeHtml(item.leaveEnd)}" class="btn btn-xs btn-success">${returnBtnLabel}</button>
                    </div>
                </div>
            `;
        }).join("");
    } else {
        dom.travelAlertSection.classList.add("hidden");
        dom.travelingList.innerHTML = "";
    }

    updateFilterUI();
    renderTableRows();
}

function renderTableRows() {
    const refDate = getActiveRefDate();
    const searchQuery = dom.searchInput.value.trim().toUpperCase();
    const statusFilter = dom.statusFilter.value;
    const rowsHtml = [];

    for (const entry of enrichedCache) {
        const { p, offNo, rank, fullName, attachedBase, state, daysSinceLeave, dayCategory } = entry;
        const {
            effStatus, effLastReturned, effDeduction, travelHome, leaveEnd, travelShip,
            sickReturnDate, weekendReturnDate, weekendDepartDate,
            isScheduledLeave, scheduledLeaveType, isSickReportToday, isWeekendReportToday
        } = state;

        if (statusFilter === "ALL_LEAVE") {
            if (!isLeaveStatus(effStatus)) continue;
        } else if (statusFilter !== "ALL" && effStatus !== statusFilter) {
            continue;
        }
        if (currentDayCategoryFilter !== "ALL" && dayCategory !== currentDayCategoryFilter) continue;
        if (searchQuery && !fullName.includes(searchQuery) && !offNo.includes(searchQuery) && !rank.includes(searchQuery)) continue;

        let pillClass = "pill-onboard";
        let statusIcon = "";
        if (effStatus === "On Leave") {
            pillClass = "pill-leave";
        } else if (effStatus === "Days Leave") {
            pillClass = "pill-days";
            statusIcon = svgIcon("calendar");
        } else if (effStatus === "Sick Leave") {
            pillClass = "pill-sick";
            statusIcon = svgIcon("medical");
        } else if (effStatus === "Weekend Leave") {
            pillClass = "pill-weekend";
            statusIcon = svgIcon("calendar");
        } else if (effStatus === "Temp Attached") {
            pillClass = "pill-attach";
        }

        let reportedOrEndHtml = `<span class="t-dim">-</span>`;
        if (effStatus === "On Board" || effStatus === "Temp Attached") {
            reportedOrEndHtml = `<span class="t-emerald">${escapeHtml(effLastReturned) || "-"}</span>`;
        } else if (effStatus === "On Leave") {
            reportedOrEndHtml = `<span class="t-rose fw-med">${escapeHtml(leaveEnd) || "-"}</span>`;
        } else if (effStatus === "Days Leave") {
            reportedOrEndHtml = `<span class="t-indigo fw-med">${escapeHtml(leaveEnd) || "-"}</span>`;
        } else if (effStatus === "Sick Leave") {
            reportedOrEndHtml = `<span class="t-cyan fw-med">${escapeHtml(leaveEnd) || "-"}</span>`;
        } else if (effStatus === "Weekend Leave") {
            reportedOrEndHtml = `<span class="t-orange fw-med">${escapeHtml(leaveEnd) || "-"}</span>`;
        }

        const wkDays = parseInt(p.leaveDays, 10) || 0;
        const wkDeductTag = wkDays >= 3 ? ` <span class="t-amber fw-semi">(-1D)</span>` : "";

        let leaveOrAttachInfoHtml = `<span class="t-dim">-</span>`;
        if (effStatus === "On Leave") {
            leaveOrAttachInfoHtml = `<span class="t-light">${escapeHtml(p.leaveStartDate) || "-"} (${escapeHtml(p.leaveDays) || "?"}D)</span>`;
        } else if (effStatus === "Days Leave") {
            leaveOrAttachInfoHtml = `<span class="t-indigo-soft">${svgIcon("calendar")} ${escapeHtml(p.leaveStartDate) || "-"} (1D) <span class="t-amber fw-semi">(-1D)</span></span>`;
        } else if (effStatus === "Sick Leave") {
            leaveOrAttachInfoHtml = `<span class="t-cyan-soft">${svgIcon("medical")} ${escapeHtml(p.leaveStartDate) || "-"} (${escapeHtml(p.leaveDays) || "?"}D &bull; No Travel)</span>`;
        } else if (effStatus === "Weekend Leave") {
            leaveOrAttachInfoHtml = `<span class="t-orange-soft">${svgIcon("clock")} ${escapeHtml(p.leaveStartDate) || "-"} (${escapeHtml(p.leaveDays) || "?"}D &bull; Out ${escapeHtml(weekendDepartDate)} 1630)${wkDeductTag}</span>`;
        } else if (effStatus === "Temp Attached") {
            const attachStr = `<span class="t-purple-soft fw-med">${escapeHtml(attachedBase) || "ATTACHED"}</span> <span class="t-muted">(${escapeHtml(p.attachDate) || "-"})</span>`;
            let extraStr = "";
            if (isScheduledLeave) {
                if (scheduledLeaveType === "Weekend Leave") {
                    extraStr = ` <span class="t-orange-soft fs-xxs ml-1">${svgIcon("calendar")} Next Weekend: ${escapeHtml(p.leaveStartDate)} (${escapeHtml(p.leaveDays)}D &bull; Out ${escapeHtml(weekendDepartDate)} 1630)</span>`;
                } else if (scheduledLeaveType === "Days Leave") {
                    extraStr = ` <span class="t-indigo-soft fs-xxs ml-1">${svgIcon("calendar")} Next Days Leave: ${escapeHtml(p.leaveStartDate)} (1D &bull; Out ${escapeHtml(travelHome)})</span>`;
                } else {
                    const label = scheduledLeaveType === "Sick Leave" ? "Next Sick" : "Next";
                    extraStr = ` <span class="t-sky fs-xxs ml-1">${svgIcon("calendar")} ${label}: ${escapeHtml(p.leaveStartDate)} (${escapeHtml(p.leaveDays)}D)</span>`;
                }
            } else if (isSickReportToday) {
                extraStr = ` <span class="t-cyan-soft fs-xxs ml-1 fw-semi">${svgIcon("bell")} Sick Leave Ended &mdash; Report Today</span>`;
            } else if (isWeekendReportToday) {
                extraStr = ` <span class="t-orange-soft fs-xxs ml-1 fw-semi">${svgIcon("bell")} Weekend Ended &mdash; Report by 0730</span>`;
            }
            leaveOrAttachInfoHtml = attachStr + extraStr;
        } else if (isScheduledLeave) {
            if (scheduledLeaveType === "Sick Leave") {
                leaveOrAttachInfoHtml = `<span class="t-cyan fw-med">${svgIcon("calendar")} Scheduled Sick: ${escapeHtml(p.leaveStartDate)} (${escapeHtml(p.leaveDays)}D)</span>`;
            } else if (scheduledLeaveType === "Weekend Leave") {
                const outText = refDate === weekendDepartDate
                    ? "Out Today 1630"
                    : `Out: ${escapeHtml(weekendDepartDate)} 1630`;
                leaveOrAttachInfoHtml = `<span class="t-orange-soft fw-med">${svgIcon("calendar")} Weekend: ${escapeHtml(p.leaveStartDate)} (${escapeHtml(p.leaveDays)}D) &bull; ${outText}</span>`;
            } else if (scheduledLeaveType === "Days Leave") {
                leaveOrAttachInfoHtml = `<span class="t-indigo-soft fw-med">${svgIcon("calendar")} Scheduled Days: ${escapeHtml(p.leaveStartDate)} (1D) &bull; Out: ${escapeHtml(travelHome)}</span>`;
            } else {
                leaveOrAttachInfoHtml = `<span class="t-sky fw-med">${svgIcon("calendar")} Scheduled: ${escapeHtml(p.leaveStartDate)} (${escapeHtml(p.leaveDays)}D) &bull; Out: ${escapeHtml(travelHome)}</span>`;
            }
        } else if (isSickReportToday) {
            leaveOrAttachInfoHtml = `<span class="t-cyan-soft fw-semi">${svgIcon("bell")} Sick Leave Ended &mdash; Due to Report Today</span>`;
        } else if (isWeekendReportToday) {
            leaveOrAttachInfoHtml = `<span class="t-orange-soft fw-semi">${svgIcon("bell")} Weekend Leave Ended &mdash; Report by 0730</span>`;
        }

        let travelOrReportHtml = `<span class="t-dim">-</span>`;
        if (effStatus === "On Leave") {
            travelOrReportHtml = `<span class="t-amber fw-med">${escapeHtml(travelShip) || "-"}</span>`;
        } else if (effStatus === "Days Leave") {
            travelOrReportHtml = `<span class="t-indigo-soft fw-med">${escapeHtml(travelShip) || "-"}</span>`;
        } else if (effStatus === "Sick Leave") {
            travelOrReportHtml = `<span class="t-cyan fw-med">Report: ${escapeHtml(sickReturnDate) || "-"}</span>`;
        } else if (effStatus === "Weekend Leave") {
            travelOrReportHtml = `<span class="t-orange-soft fw-med">Report: ${escapeHtml(weekendReturnDate) || "-"} 0730</span>`;
        } else if (isSickReportToday) {
            travelOrReportHtml = `<span class="t-amber fw-bold">Report Today</span>`;
        } else if (isWeekendReportToday) {
            travelOrReportHtml = `<span class="t-orange-soft fw-bold">Report Today (0730)</span>`;
        }

        const hasValidDays = daysSinceLeave !== null && daysSinceLeave >= 0;
        const daysColorClass = !hasValidDays
            ? "t-dim"
            : (daysSinceLeave > 30 ? "t-rose" : "t-emerald");
        const deductDisplay = (hasValidDays && effDeduction > 0)
            ? ` <span class="fs-xs t-orange-soft" style="font-weight:400;">(-${effDeduction})</span>`
            : "";

        rowsHtml.push(`
            <tr>
                <td class="mono fs-xs t-light">${escapeHtml(offNo)}</td>
                <td class="fw-semi t-white">${escapeHtml(rank)} ${escapeHtml(fullName)}</td>
                <td><span class="status-pill ${pillClass}">${statusIcon}${escapeHtml(effStatus)}</span></td>
                <td class="fs-xs">${reportedOrEndHtml}</td>
                <td class="fs-xs">${leaveOrAttachInfoHtml}</td>
                <td class="fs-xs">${travelOrReportHtml}</td>
                <td class="fw-bold ${daysColorClass}">${hasValidDays ? `${daysSinceLeave} DAYS${deductDisplay}` : "-"}</td>
                <td class="actions-cell no-print">
                    <button type="button" data-action="edit" data-id="${escapeHtml(p.id)}" class="icon-btn icon-btn--edit" title="Edit" aria-label="Edit">${svgIcon("edit")}</button>
                    <button type="button" data-action="delete" data-id="${escapeHtml(p.id)}" class="icon-btn icon-btn--delete" title="Delete" aria-label="Delete">${svgIcon("trash")}</button>
                </td>
            </tr>
        `);
    }

    dom.personnelTableBody.innerHTML = rowsHtml.length > 0
        ? rowsHtml.join("")
        : `<tr><td colspan="8" class="empty-row">No matching records found.</td></tr>`;
}

// =========================================
// MONTHLY TIMELINE / GANTT VIEW LOGIC
// =========================================
function toggleMonthlyView() {
    isMonthlyViewActive = !isMonthlyViewActive;
    dom.dashboardView.classList.toggle("hidden", isMonthlyViewActive);
    dom.monthlyView.classList.toggle("hidden", !isMonthlyViewActive);
    dom.toggleMonthlyViewBtn.classList.toggle("is-active", isMonthlyViewActive);
    dom.toggleMonthlyViewLabel.textContent = isMonthlyViewActive ? "Dashboard" : "Monthly View";

    if (isMonthlyViewActive) {
        if (!dom.mvMonthPicker.value) {
            dom.mvMonthPicker.value = getLocalCurrentMonthStr();
        }
        renderMonthlyTimeline();
    }
}

function shiftMonthlyPicker(deltaMonths) {
    const cur = dom.mvMonthPicker.value || getLocalCurrentMonthStr();
    const [y, m] = cur.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
    dom.mvMonthPicker.value = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
    renderMonthlyTimeline();
}

function getMonthDaysMeta(monthStr) {
    const [year, month] = monthStr.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(Date.UTC(year, month - 1, d));
        const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const dow = dt.getUTCDay();
        days.push({
            dayNum: d,
            dateStr,
            dayName: weekdayNames[dow],
            isWeekend: dow === 0 || dow === 6
        });
    }
    return days;
}

function buildActiveIntervalsForPerson(p) {
    const intervals = [];

    // 1. Ongoing or Pre-Leave Temp Draft
    if (p.status === "Temp Attached" || p.preLeaveStatus === "Temp Attached") {
        intervals.push({
            id: p.id,
            source: "PERSONNEL_DRAFT",
            personId: p.id,
            type: "Temp Attached",
            attachedBase: p.attachedBase || "",
            startDate: p.attachDate || "2000-01-01",
            endDate: "9999-12-31", // Continues until On Board or another Leave
            travelHomeDate: "",
            travelShipDate: "",
            rawRecord: p
        });
    }

    // 2. Active or Scheduled Leave on Personnel Record
    const leaveType = isLeaveStatus(p.status) ? p.status : (p.scheduledLeaveType || "");
    if (isLeaveStatus(leaveType) && p.leaveStartDate) {
        const tempP = { ...p, status: leaveType };
        const isTravel = isTravelLeaveStatus(leaveType);
        const start = p.leaveStartDate;
        const end = getLeaveEndDate(tempP) || start;
        const tHome = isTravel ? getTravelHomeDate(tempP) : "";
        const tShip = isTravel ? getTravelShipDate(tempP) : "";

        intervals.push({
            id: p.id,
            source: "PERSONNEL_LEAVE",
            personId: p.id,
            type: leaveType,
            attachedBase: "",
            startDate: start,
            endDate: end,
            days: leaveType === "Days Leave" ? 1 : (parseInt(p.leaveDays, 10) || 1),
            travelHomeDate: tHome,
            travelShipDate: tShip,
            rawRecord: p
        });
    }

    return intervals;
}

async function renderMonthlyTimeline() {
    const monthStr = dom.mvMonthPicker.value || getLocalCurrentMonthStr();
    const todayStr = getLocalTodayStr();
    const daysMeta = getMonthDaysMeta(monthStr);
    const monthStart = `${monthStr}-01`;
    const monthEnd = daysMeta[daysMeta.length - 1].dateStr;

    // Determine if we need Google Drive Archive for older months (> 60 days ago)
    const cutoffStr = addDaysToDateStr(todayStr, -FIREBASE_RETENTION_DAYS);
    let driveRecords = [];
    if (monthStart < cutoffStr && driveScriptUrl) {
        dom.mvSourceBadge.textContent = "Loading Google Drive 24M Archive...";
        driveRecords = await fetchMonthFromDriveArchive(monthStr);
        dom.mvSourceBadge.textContent = `Firebase + Drive Archive (${driveRecords.length} archived)`;
    } else {
        dom.mvSourceBadge.textContent = "Live + 2M Firebase History";
    }

    // Combine Firebase 2M History + Google Drive 24M Archive (Deduplicated by id)
    const historyMap = new Map();
    firebaseHistoryData.forEach(h => { if (h && h.id) historyMap.set(h.id, { ...h, _source: "FIREBASE_HISTORY" }); });
    driveRecords.forEach(h => { if (h && h.id && !historyMap.has(h.id)) historyMap.set(h.id, { ...h, _source: "DRIVE_ARCHIVE" }); });
    const allHistory = Array.from(historyMap.values());

    // Render Table Header
    const headCells = daysMeta.map(d => {
        const cls = [
            d.dateStr === todayStr ? "mv-is-today" : "",
            d.isWeekend ? "mv-is-weekend-col" : ""
        ].filter(Boolean).join(" ");
        return `<th class="${cls}"><span class="mv-day-num">${d.dayNum}</span><span class="mv-day-name">${d.dayName}</span></th>`;
    }).join("");

    dom.mvTimelineHead.innerHTML = `
        <tr>
            <th class="mv-sticky-col">Rank / Rate &amp; Name</th>
            ${headCells}
        </tr>
    `;

    // Filters
    const typeFilter = dom.mvTypeFilter.value;
    const searchQuery = dom.mvSearchInput.value.trim().toUpperCase();

    const rowsHtml = [];

    for (const p of personnelData) {
        const offNo = (p.officialNo || "").toUpperCase();
        const rank = (p.rank || "").toUpperCase();
        const fullName = (p.fullName || "").toUpperCase();

        if (searchQuery && !fullName.includes(searchQuery) && !offNo.includes(searchQuery) && !rank.includes(searchQuery)) {
            continue;
        }

        // Collect all intervals (History + Current Active/Scheduled) for this person
        const personHist = allHistory
            .filter(h => (h.personId && h.personId === p.id) || (h.officialNo && h.officialNo.toUpperCase() === offNo))
            .map(h => ({
                id: h.id,
                source: h._source,
                personId: p.id,
                type: h.type,
                attachedBase: h.attachedBase || "",
                startDate: h.startDate,
                endDate: h.endDate || h.startDate,
                days: h.days || 1,
                travelHomeDate: h.travelHomeDate || "",
                travelShipDate: h.travelShipDate || "",
                rawRecord: h
            }));

        const activeIntervals = buildActiveIntervalsForPerson(p);
        const combined = [...personHist, ...activeIntervals];

        // Map each day of month to its highest-priority event (Leave overrides Temp Draft on leave days)
        const dayEventMap = {};
        let hasAnyInMonth = false;
        let matchesTypeFilter = typeFilter === "ALL";

        for (const d of daysMeta) {
            let chosen = null;

            // 1. Check Temp Drafts first (base layer)
            for (const iv of combined) {
                if (iv.type !== "Temp Attached") continue;
                if (d.dateStr >= iv.startDate && d.dateStr <= iv.endDate) {
                    chosen = { interval: iv, role: "DRAFT" };
                }
            }

            // 2. Check Leaves & Travel Days (top layer — overrides Temp Draft during leave days)
            for (const iv of combined) {
                if (iv.type === "Temp Attached") continue;
                if (iv.travelHomeDate && d.dateStr === iv.travelHomeDate) {
                    chosen = { interval: iv, role: "TRAVEL_HOME" };
                } else if (iv.travelShipDate && d.dateStr === iv.travelShipDate) {
                    chosen = { interval: iv, role: "TRAVEL_SHIP" };
                } else if (d.dateStr >= iv.startDate && d.dateStr <= iv.endDate) {
                    chosen = { interval: iv, role: "LEAVE" };
                }
            }

            if (chosen) {
                dayEventMap[d.dateStr] = chosen;
                hasAnyInMonth = true;
                if (typeFilter === "ACTIVE_IN_MONTH") matchesTypeFilter = true;
                else if (typeFilter === chosen.interval.type) matchesTypeFilter = true;
            }
        }

        if (!matchesTypeFilter) continue;

        const dayCellsHtml = daysMeta.map(d => {
            const ev = dayEventMap[d.dateStr];
            const tdCls = d.dateStr === todayStr ? "mv-cell mv-is-today" : "mv-cell";

            if (!ev) {
                return `<td class="${tdCls}" data-mv-action="add" data-person-id="${escapeHtml(p.id)}" data-date="${d.dateStr}" title="Click to add Leave / Temp Draft on ${d.dateStr}"></td>`;
            }

            const { interval, role } = ev;
            let barClass = "mv-bar--leave";
            let barCode = "LV";
            let tooltip = `${interval.type}: ${interval.startDate} to ${interval.endDate}`;

            if (role === "TRAVEL_HOME") {
                barClass = "mv-bar--travel";
                barCode = "TRV";
                tooltip = `Travel to Home (${interval.type} starts ${interval.startDate})`;
            } else if (role === "TRAVEL_SHIP") {
                barClass = "mv-bar--travel";
                barCode = "TRV";
                tooltip = `Travel to Ship (${interval.type} ended ${interval.endDate})`;
            } else if (interval.type === "Temp Attached") {
                barClass = "mv-bar--draft";
                barCode = "TD";
                tooltip = `Temp Draft: ${interval.attachedBase || "Attached"} (From ${interval.startDate})`;
            } else if (interval.type === "Days Leave") {
                barClass = "mv-bar--days";
                barCode = "DL";
                tooltip = `Days Leave: ${interval.startDate}`;
            } else if (interval.type === "Weekend Leave") {
                barClass = "mv-bar--weekend";
                barCode = "WK";
                tooltip = `Weekend Leave: ${interval.startDate} to ${interval.endDate}`;
            } else if (interval.type === "Sick Leave") {
                barClass = "mv-bar--sick";
                barCode = "SK";
                tooltip = `Sick Leave: ${interval.startDate} to ${interval.endDate}`;
            }

            return `
                <td class="${tdCls}" data-mv-action="edit" data-person-id="${escapeHtml(p.id)}" data-record-id="${escapeHtml(interval.id)}" data-source="${escapeHtml(interval.source)}" data-type="${escapeHtml(interval.type)}" data-date="${d.dateStr}" title="${escapeHtml(tooltip)} — Click to Edit">
                    <div class="mv-bar ${barClass}">${barCode}</div>
                </td>
            `;
        }).join("");

        rowsHtml.push(`
            <tr>
                <td class="mv-sticky-col">
                    <div class="mv-person-name">${escapeHtml(rank)} ${escapeHtml(fullName)}</div>
                    <div class="mv-person-meta">${escapeHtml(offNo)}</div>
                </td>
                ${dayCellsHtml}
            </tr>
        `);
    }

    dom.mvTimelineBody.innerHTML = rowsHtml.length > 0
        ? rowsHtml.join("")
        : `<tr><td colspan="${daysMeta.length + 1}" class="empty-row">No matching personnel or entries for ${escapeHtml(monthStr)}.</td></tr>`;
}

// =========================================
// QUICK-EDIT POPUP LOGIC (MONTHLY VIEW)
// =========================================
function updateQuickEditPreview() {
    const type = dom.qeEntryType.value;
    const isDraft = type === "Temp Attached";
    const isDays = type === "Days Leave";
    const isTravel = type === "On Leave" || isDays;

    dom.qeLeaveFields.classList.toggle("hidden", isDraft);
    dom.qeDraftFields.classList.toggle("hidden", !isDraft);
    dom.qePreviewBox.classList.toggle("hidden", isDraft);

    if (isDraft) return;

    if (isDays) {
        dom.qeDaysInput.value = 1;
        dom.qeDaysInput.readOnly = true;
    } else {
        dom.qeDaysInput.readOnly = false;
    }

    dom.qeStartLabel.textContent = type === "Weekend Leave" ? "First Leave Day *" : "Leave Start Date *";

    const start = dom.qeStartDate.value;
    const days = isDays ? 1 : parseInt(dom.qeDaysInput.value, 10);

    if (!start || isNaN(days) || days < 1) {
        dom.qePrevHome.textContent = "-";
        dom.qePrevEnd.textContent = "-";
        dom.qePrevShip.textContent = "-";
        return;
    }

    const end = addDaysToDateStr(start, days - 1);
    const ship = addDaysToDateStr(start, days);
    dom.qePrevHome.textContent = isTravel ? addDaysToDateStr(start, -1) : (type === "Weekend Leave" ? `${addDaysToDateStr(start, -1)} (1630)` : "None");
    dom.qePrevEnd.textContent = end;
    dom.qePrevShip.textContent = isTravel ? ship : (type === "Weekend Leave" ? `${ship} (0730)` : ship);
}

function openQuickEditForAdd(personId, clickedDate) {
    const person = personnelData.find(p => p.id === personId);
    if (!person) return;

    dom.qeMode.value = "ADD";
    dom.qePersonId.value = personId;
    dom.qeRecordId.value = "";
    dom.qeSource.value = "NEW";

    dom.qeModalTitle.innerHTML = `${svgIcon("calendar", "svg-md t-amber")} Add Leave / Temp Draft`;
    dom.qePersonTitle.textContent = `${(person.rank || "").toUpperCase()} ${(person.fullName || "").toUpperCase()} (${(person.officialNo || "").toUpperCase()})`;
    dom.qeRecordSubtitle.textContent = `Scheduling starting on ${clickedDate}`;

    dom.qeEntryType.disabled = false;
    dom.qeEntryType.value = "On Leave";
    dom.qeStartDate.value = clickedDate;
    dom.qeDaysInput.value = 3;
    dom.qeDraftBase.value = "";
    dom.qeDraftStart.value = clickedDate;
    dom.qeDraftEnd.value = "";

    dom.qeQuickExtendBar.classList.add("hidden");
    dom.qeDeleteBtn.classList.add("hidden");
    dom.qeEndDraftBtn.classList.add("hidden");

    updateQuickEditPreview();
    dom.quickEditModal.classList.remove("hidden");
}

function openQuickEditForExisting(personId, recordId, source, entryType) {
    const person = personnelData.find(p => p.id === personId);
    if (!person) return;

    dom.qeMode.value = "EDIT";
    dom.qePersonId.value = personId;
    dom.qeRecordId.value = recordId;
    dom.qeSource.value = source;

    dom.qeModalTitle.innerHTML = `${svgIcon("edit", "svg-md t-amber")} Edit / Extend Entry`;
    dom.qePersonTitle.textContent = `${(person.rank || "").toUpperCase()} ${(person.fullName || "").toUpperCase()} (${(person.officialNo || "").toUpperCase()})`;

    dom.qeDeleteBtn.classList.remove("hidden");
    dom.qeEndDraftBtn.classList.add("hidden");
    dom.qeQuickExtendBar.classList.add("hidden");

    if (source === "PERSONNEL_DRAFT") {
        dom.qeEntryType.value = "Temp Attached";
        dom.qeEntryType.disabled = true;
        dom.qeRecordSubtitle.textContent = "Active Temporary Draft (Ongoing)";
        dom.qeDraftBase.value = person.attachedBase || "";
        dom.qeDraftStart.value = person.attachDate || "";
        dom.qeDraftEnd.value = "";
        dom.qeEndDraftBtn.classList.remove("hidden");
    } else if (source === "PERSONNEL_LEAVE") {
        const activeType = isLeaveStatus(person.status) ? person.status : (person.scheduledLeaveType || entryType);
        dom.qeEntryType.value = activeType;
        dom.qeEntryType.disabled = false;
        dom.qeRecordSubtitle.textContent = "Active / Scheduled Leave";
        dom.qeStartDate.value = person.leaveStartDate || "";
        dom.qeDaysInput.value = activeType === "Days Leave" ? 1 : (parseInt(person.leaveDays, 10) || 1);
        if (activeType !== "Days Leave") {
            dom.qeQuickExtendBar.classList.remove("hidden");
        }
    } else {
        // FIREBASE_HISTORY or DRIVE_ARCHIVE
        let histRec = firebaseHistoryData.find(h => h.id === recordId);
        if (!histRec) {
            for (const mList of Object.values(driveArchiveCache)) {
                const found = mList.find(h => h.id === recordId);
                if (found) { histRec = found; break; }
            }
        }
        if (!histRec) return;

        dom.qeEntryType.value = histRec.type || entryType;
        dom.qeEntryType.disabled = true;
        dom.qeRecordSubtitle.textContent = source === "DRIVE_ARCHIVE" ? "Archived Record (Google Drive 24M)" : "Past History Record (Last 2 Months)";

        if (histRec.type === "Temp Attached") {
            dom.qeDraftBase.value = histRec.attachedBase || "";
            dom.qeDraftStart.value = histRec.startDate || "";
            dom.qeDraftEnd.value = histRec.endDate || "";
        } else {
            dom.qeStartDate.value = histRec.startDate || "";
            dom.qeDaysInput.value = histRec.days || 1;
            if (histRec.type !== "Days Leave") {
                dom.qeQuickExtendBar.classList.remove("hidden");
            }
        }
    }

    updateQuickEditPreview();
    dom.quickEditModal.classList.remove("hidden");
}

function closeQuickEditModal() {
    dom.quickEditModal.classList.add("hidden");
}

async function handleQuickEditSubmit(e) {
    e.preventDefault();
    const mode = dom.qeMode.value;
    const personId = dom.qePersonId.value;
    const recordId = dom.qeRecordId.value;
    const source = dom.qeSource.value;
    const entryType = dom.qeEntryType.value;
    const person = personnelData.find(p => p.id === personId);
    if (!person) return;

    dom.saveQeBtn.disabled = true;
    dom.saveQeBtn.textContent = "Saving...";

    try {
        const todayStr = getLocalTodayStr();

        // CASE 1: Adding a new Leave or Temp Draft from Monthly View
        if (mode === "ADD") {
            if (entryType === "Temp Attached") {
                const base = dom.qeDraftBase.value.trim().toUpperCase();
                const dStart = dom.qeDraftStart.value;
                const dEnd = dom.qeDraftEnd.value;
                if (!base || !dStart) {
                    alert("Please enter Attached Base and Draft Start Date.");
                    return;
                }

                // If End Date is already in the past, save directly to history
                if (dEnd && dEnd < todayStr) {
                    await saveHistoryEntryToFirestore({
                        personId: person.id,
                        officialNo: (person.officialNo || "").toUpperCase(),
                        rank: (person.rank || "").toUpperCase(),
                        fullName: (person.fullName || "").toUpperCase(),
                        type: "Temp Attached",
                        attachedBase: base,
                        startDate: dStart,
                        endDate: dEnd,
                        days: Math.max(1, (getDaysDifference(dStart, dEnd) ?? 0) + 1),
                        travelHomeDate: "",
                        travelShipDate: "",
                        archivedAt: new Date().toISOString()
                    });
                } else {
                    await updateDoc(doc(db, COLLECTION_NAME, personId), {
                        status: "Temp Attached",
                        attachedBase: base,
                        attachDate: dStart
                    });
                }
            } else {
                const startStr = dom.qeStartDate.value;
                const days = entryType === "Days Leave" ? 1 : parseInt(dom.qeDaysInput.value, 10);
                if (!startStr || isNaN(days) || days < 1) return;

                const isTravel = isTravelLeaveStatus(entryType);
                const endStr = addDaysToDateStr(startStr, days - 1);
                const travelHomeVal = isTravel ? addDaysToDateStr(startStr, -1) : "";
                const travelShipVal = isTravel ? addDaysToDateStr(startStr, days) : "";
                const effectiveEnd = isTravel ? travelShipVal : endStr;

                // If entire leave is in the past, save directly to history
                if (effectiveEnd < todayStr) {
                    await saveHistoryEntryToFirestore({
                        personId: person.id,
                        officialNo: (person.officialNo || "").toUpperCase(),
                        rank: (person.rank || "").toUpperCase(),
                        fullName: (person.fullName || "").toUpperCase(),
                        type: entryType,
                        attachedBase: "",
                        startDate: startStr,
                        endDate: endStr,
                        days,
                        travelHomeDate: travelHomeVal,
                        travelShipDate: travelShipVal,
                        archivedAt: new Date().toISOString()
                    });
                } else {
                    const effectiveStart = isTravel ? travelHomeVal : startStr;
                    const isFuture = effectiveStart > todayStr;
                    const basePreLeave = (person.status === "Temp Attached" || person.preLeaveStatus === "Temp Attached")
                        ? "Temp Attached"
                        : "On Board";

                    await updateDoc(doc(db, COLLECTION_NAME, personId), {
                        status: isFuture ? basePreLeave : entryType,
                        scheduledLeaveType: isFuture ? entryType : "",
                        travelHomeDate: travelHomeVal,
                        leaveStartDate: startStr,
                        leaveDays: days,
                        travelingDate: travelShipVal,
                        preLeaveStatus: basePreLeave
                    });
                }
            }
            closeQuickEditModal();
            return;
        }

        // CASE 2: Editing Active Temp Draft
        if (source === "PERSONNEL_DRAFT") {
            const base = dom.qeDraftBase.value.trim().toUpperCase();
            const dStart = dom.qeDraftStart.value;
            const dEnd = dom.qeDraftEnd.value;
            if (!base || !dStart) {
                alert("Please enter Attached Base and Start Date.");
                return;
            }
            if (dEnd) {
                // Ending the Temp Draft on dEnd -> save to history & return On Board
                await saveHistoryEntryToFirestore({
                    personId: person.id,
                    officialNo: (person.officialNo || "").toUpperCase(),
                    rank: (person.rank || "").toUpperCase(),
                    fullName: (person.fullName || "").toUpperCase(),
                    type: "Temp Attached",
                    attachedBase: base,
                    startDate: dStart,
                    endDate: dEnd,
                    days: Math.max(1, (getDaysDifference(dStart, dEnd) ?? 0) + 1),
                    travelHomeDate: "",
                    travelShipDate: "",
                    archivedAt: new Date().toISOString()
                });
                await updateDoc(doc(db, COLLECTION_NAME, personId), {
                    status: isLeaveStatus(person.status) ? person.status : "On Board",
                    preLeaveStatus: isLeaveStatus(person.status) ? "On Board" : "",
                    attachedBase: "",
                    attachDate: ""
                });
            } else {
                await updateDoc(doc(db, COLLECTION_NAME, personId), {
                    attachedBase: base,
                    attachDate: dStart
                });
            }
            closeQuickEditModal();
            return;
        }

        // CASE 3: Editing Active / Scheduled Leave
        if (source === "PERSONNEL_LEAVE") {
            const startStr = dom.qeStartDate.value;
            const days = entryType === "Days Leave" ? 1 : parseInt(dom.qeDaysInput.value, 10);
            if (!startStr || isNaN(days) || days < 1) return;

            const isTravel = isTravelLeaveStatus(entryType);
            const travelHomeVal = isTravel ? addDaysToDateStr(startStr, -1) : "";
            const travelShipVal = isTravel ? addDaysToDateStr(startStr, days) : "";
            const effectiveStart = isTravel ? travelHomeVal : startStr;
            const isFuture = effectiveStart > todayStr;
            const basePreLeave = person.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board";

            await updateDoc(doc(db, COLLECTION_NAME, personId), {
                status: isFuture ? basePreLeave : entryType,
                scheduledLeaveType: isFuture ? entryType : "",
                travelHomeDate: travelHomeVal,
                leaveStartDate: startStr,
                leaveDays: days,
                travelingDate: travelShipVal,
                preLeaveStatus: basePreLeave
            });
            closeQuickEditModal();
            return;
        }

        // CASE 4: Editing Past History Record (Firebase 2M or Google Drive 24M)
        if (source === "FIREBASE_HISTORY" || source === "DRIVE_ARCHIVE") {
            let updatedFields = {};
            if (entryType === "Temp Attached") {
                const base = dom.qeDraftBase.value.trim().toUpperCase();
                const dStart = dom.qeDraftStart.value;
                const dEnd = dom.qeDraftEnd.value || dStart;
                updatedFields = {
                    attachedBase: base,
                    startDate: dStart,
                    endDate: dEnd,
                    days: Math.max(1, (getDaysDifference(dStart, dEnd) ?? 0) + 1)
                };
            } else {
                const startStr = dom.qeStartDate.value;
                const days = entryType === "Days Leave" ? 1 : parseInt(dom.qeDaysInput.value, 10);
                const isTravel = isTravelLeaveStatus(entryType);
                updatedFields = {
                    startDate: startStr,
                    endDate: addDaysToDateStr(startStr, days - 1),
                    days,
                    travelHomeDate: isTravel ? addDaysToDateStr(startStr, -1) : "",
                    travelShipDate: isTravel ? addDaysToDateStr(startStr, days) : ""
                };
            }

            if (source === "FIREBASE_HISTORY") {
                await updateDoc(doc(db, HISTORY_COLLECTION, recordId), updatedFields);
            } else {
                // Update in Google Drive Archive
                let orig = null;
                for (const mList of Object.values(driveArchiveCache)) {
                    const found = mList.find(h => h.id === recordId);
                    if (found) { orig = found; break; }
                }
                if (orig) {
                    const merged = { ...orig, ...updatedFields };
                    await postToDriveArchive({ action: "update", record: merged });
                    driveArchiveCache = {};
                    await renderMonthlyTimeline();
                }
            }
            closeQuickEditModal();
        }
    } catch (err) {
        console.error("Quick Edit Save Error:", err);
        alert("Failed to update entry: " + err.message);
    } finally {
        dom.saveQeBtn.disabled = false;
        dom.saveQeBtn.textContent = "Save Changes";
    }
}

async function handleQuickEditDelete() {
    const personId = dom.qePersonId.value;
    const recordId = dom.qeRecordId.value;
    const source = dom.qeSource.value;
    const person = personnelData.find(p => p.id === personId);

    if (!confirm("Are you sure you want to delete this entry?")) return;

    dom.qeDeleteBtn.disabled = true;
    try {
        if (source === "PERSONNEL_DRAFT" && person) {
            await updateDoc(doc(db, COLLECTION_NAME, personId), {
                status: isLeaveStatus(person.status) ? person.status : "On Board",
                preLeaveStatus: isLeaveStatus(person.status) ? "On Board" : "",
                attachedBase: "",
                attachDate: ""
            });
        } else if (source === "PERSONNEL_LEAVE" && person) {
            const restored = person.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board";
            const payload = {
                status: restored,
                scheduledLeaveType: "",
                travelHomeDate: "",
                leaveStartDate: "",
                leaveDays: "",
                travelingDate: "",
                preLeaveStatus: ""
            };
            if (restored !== "Temp Attached") {
                payload.attachedBase = "";
                payload.attachDate = "";
            }
            await updateDoc(doc(db, COLLECTION_NAME, personId), payload);
        } else if (source === "FIREBASE_HISTORY") {
            await deleteDoc(doc(db, HISTORY_COLLECTION, recordId));
        } else if (source === "DRIVE_ARCHIVE") {
            await postToDriveArchive({ action: "delete", id: recordId });
            driveArchiveCache = {};
            await renderMonthlyTimeline();
        }
        closeQuickEditModal();
    } catch (err) {
        console.error("Quick Edit Delete Error:", err);
        alert("Failed to delete entry: " + err.message);
    } finally {
        dom.qeDeleteBtn.disabled = false;
    }
}

async function handleQuickEditEndDraftNow() {
    const personId = dom.qePersonId.value;
    const person = personnelData.find(p => p.id === personId);
    if (!person) return;

    const todayStr = getLocalTodayStr();
    if (!confirm(`End Temp Draft for ${person.rank} ${person.fullName} and return On Board today (${todayStr})?`)) return;

    dom.qeEndDraftBtn.disabled = true;
    try {
        const histEntry = buildHistoryEntryFromPerson(person, "Temp Attached", todayStr);
        if (histEntry) await saveHistoryEntryToFirestore(histEntry);

        await updateDoc(doc(db, COLLECTION_NAME, personId), {
            status: isLeaveStatus(person.status) ? person.status : "On Board",
            preLeaveStatus: isLeaveStatus(person.status) ? "On Board" : "",
            attachedBase: "",
            attachDate: ""
        });
        closeQuickEditModal();
    } catch (err) {
        console.error("End Draft Error:", err);
        alert("Failed to end Temp Draft: " + err.message);
    } finally {
        dom.qeEndDraftBtn.disabled = false;
    }
}

// =========================================
// Filters
// =========================================
function filterByCategory(cat) {
    currentDayCategoryFilter = cat;
    if (cat !== "ALL") {
        const statusVal = dom.statusFilter.value;
        if (isLeaveStatus(statusVal) || statusVal === "ALL_LEAVE") {
            dom.statusFilter.value = "ALL";
        }
    }
    updateFilterUI();
    renderTableRows();
}

function onStatusFilterChange() {
    const statusVal = dom.statusFilter.value;
    if (isLeaveStatus(statusVal) || statusVal === "ALL_LEAVE") {
        currentDayCategoryFilter = "ALL";
        updateFilterUI();
    }
    renderTableRows();
}

function resetAllFilters() {
    currentDayCategoryFilter = "ALL";
    dom.statusFilter.value = "ALL";
    dom.searchInput.value = "";
    updateFilterUI();
    renderTableRows();
}

// =========================================
// Add / Extend Leave Modal
// =========================================
function exitExtendSickUI() {
    isExtendSickMode = false;
    dom.leaveModalTitle.innerHTML = `${svgIcon("suitcase", "svg-md t-rose")} Add / Schedule Leave`;
    dom.calcLeaveDaysLabel.textContent = "Number of Leave Days *";
    dom.leaveExtendBanner.classList.add("hidden");
}

function populateLeavePersonDropdown(refDate) {
    dom.leavePersonSelect.innerHTML = personnelData.map(p => {
        const { effStatus, isScheduledLeave, scheduledLeaveType } = getEffectiveState(p, refDate);
        let schedTag = "LEAVE";
        if (scheduledLeaveType === "Sick Leave") schedTag = "SICK";
        else if (scheduledLeaveType === "Weekend Leave") schedTag = "WEEKEND";
        else if (scheduledLeaveType === "Days Leave") schedTag = "DAYS";
        const statusLabel = isScheduledLeave
            ? `${effStatus} • SCHEDULED ${schedTag}`
            : effStatus;
        return `<option value="${escapeHtml(p.id)}">${escapeHtml((p.rank || "").toUpperCase())} | ${escapeHtml((p.officialNo || "").toUpperCase())} - ${escapeHtml((p.fullName || "").toUpperCase())} (${escapeHtml(statusLabel)})</option>`;
    }).join("");
}

function openAddLeaveModal() {
    if (personnelData.length === 0) {
        alert("Please add personnel records first.");
        return;
    }
    exitExtendSickUI();
    populateLeavePersonDropdown(getActiveRefDate());
    dom.leaveForm.reset();
    dom.leaveTypeSelect.value = "On Leave";
    dom.calcLeaveDays.readOnly = false;
    calculateLeaveDates();
    checkSelectedLeaveWarning();
    dom.leaveModal.classList.remove("hidden");
}

function openExtendSickModal(personId) {
    const person = personnelData.find(item => item.id === personId);
    if (!person) return;

    isExtendSickMode = true;
    populateLeavePersonDropdown(getActiveRefDate());
    dom.leaveForm.reset();
    dom.leavePersonSelect.value = personId;
    dom.leaveTypeSelect.value = "Sick Leave";
    dom.calcLeaveDays.readOnly = false;

    const prevDays = parseInt(person.leaveDays, 10) || 1;
    const origStart = person.leaveStartDate || getActiveRefDate();
    dom.calcLeaveStart.value = origStart;
    dom.calcLeaveDays.value = prevDays + 1;

    dom.leaveModalTitle.innerHTML = `${svgIcon("medical", "svg-md t-cyan")} Extend Sick Leave`;
    dom.calcLeaveDaysLabel.textContent = "New Total Sick Days *";

    dom.leaveExtendBanner.innerHTML = `${svgIcon("medical")} Extending continuous Sick Leave from <b>${escapeHtml(origStart)}</b> (previously <b>${prevDays}D</b>). Enter the new <b>total</b> days.`;
    dom.leaveExtendBanner.classList.remove("hidden");
    dom.leaveOverlapWarning.classList.add("hidden");

    calculateLeaveDates();
    dom.leaveModal.classList.remove("hidden");
}

function closeAddLeaveModal() {
    exitExtendSickUI();
    dom.leaveModal.classList.add("hidden");
}

function checkSelectedLeaveWarning() {
    if (isExtendSickMode) {
        dom.leaveOverlapWarning.classList.add("hidden");
        return;
    }
    const person = personnelData.find(item => item.id === dom.leavePersonSelect.value);
    if (!person) {
        dom.leaveOverlapWarning.classList.add("hidden");
        return;
    }
    const todayState = getEffectiveState(person, getLocalTodayStr());
    if (todayState.effStatus === "On Leave") {
        dom.leaveOverlapWarning.innerHTML = `${svgIcon("alert")} Currently on <b>Normal Leave</b> (${escapeHtml(person.leaveStartDate)} for ${escapeHtml(person.leaveDays)}D). Saving will overwrite active leave.`;
        dom.leaveOverlapWarning.classList.remove("hidden");
    } else if (todayState.effStatus === "Days Leave") {
        dom.leaveOverlapWarning.innerHTML = `${svgIcon("alert")} Currently on <b>Days Leave</b> (${escapeHtml(person.leaveStartDate)} for 1D). Saving will overwrite active days leave.`;
        dom.leaveOverlapWarning.classList.remove("hidden");
    } else if (todayState.effStatus === "Sick Leave") {
        dom.leaveOverlapWarning.innerHTML = `${svgIcon("alert")} Currently on <b>Sick Leave</b> (${escapeHtml(person.leaveStartDate)} for ${escapeHtml(person.leaveDays)}D). Saving will overwrite active sick leave.`;
        dom.leaveOverlapWarning.classList.remove("hidden");
    } else if (todayState.effStatus === "Weekend Leave") {
        dom.leaveOverlapWarning.innerHTML = `${svgIcon("alert")} Currently on <b>Weekend Leave</b> (${escapeHtml(person.leaveStartDate)} for ${escapeHtml(person.leaveDays)}D). Saving will overwrite active weekend leave.`;
        dom.leaveOverlapWarning.classList.remove("hidden");
    } else if (todayState.isScheduledLeave) {
        dom.leaveOverlapWarning.innerHTML = `${svgIcon("alert")} Already has <b>Scheduled ${escapeHtml(todayState.scheduledLeaveType)}</b> (${escapeHtml(person.leaveStartDate)} for ${escapeHtml(person.leaveDays)}D). Saving will replace it.`;
        dom.leaveOverlapWarning.classList.remove("hidden");
    } else {
        dom.leaveOverlapWarning.classList.add("hidden");
    }
}

function calculateLeaveDates() {
    const leaveType = dom.leaveTypeSelect.value;
    const isSick = leaveType === "Sick Leave";
    const isWeekend = leaveType === "Weekend Leave";
    const isDaysLeave = leaveType === "Days Leave";

    if (isDaysLeave) {
        dom.calcLeaveDays.value = 1;
        dom.calcLeaveDays.readOnly = true;
    } else {
        dom.calcLeaveDays.readOnly = false;
    }

    const startStr = dom.calcLeaveStart.value;
    const days = isDaysLeave ? 1 : parseInt(dom.calcLeaveDays.value, 10);

    dom.calcLeaveStartLabel.textContent = isWeekend
        ? "First Leave Day (e.g. Saturday) *"
        : "Leave Start Date *";
    dom.calcLeaveDays.placeholder = isWeekend ? "e.g. 2 (Sat-Sun)" : "e.g. 5";

    dom.previewTravelHomeRow.classList.toggle("hidden", isSick);
    dom.previewTravelHomeLabel.textContent = isWeekend
        ? "Departure from Ship (Stays On Board):"
        : (isDaysLeave ? "Travel to Home (Auto Days Leave From):" : "Travel to Home (Auto On Leave From):");

    if (isSick) {
        dom.previewLeaveEndLabel.textContent = "Sick Leave End Date (Last Day):";
        dom.previewTravelShipLabel.textContent = "Reporting Date (Auto On Board & Alert):";
        dom.previewLeaveNote.innerHTML = `${svgIcon("medical", "svg-sm t-cyan")} No travel days. Auto switches to On Board on Reporting Date with an alert. Days Since Last Normal Leave will NOT reset.`;
    } else if (isWeekend) {
        dom.previewLeaveEndLabel.textContent = "Weekend Leave End Date (Last Day):";
        dom.previewTravelShipLabel.textContent = "Reporting Date (Auto On Board & Alert):";
        if (!isNaN(days) && days >= 3) {
            dom.previewLeaveNote.innerHTML = `${svgIcon("alert", "svg-sm t-orange")} <span class="t-orange-soft fw-semi">3+ Days Weekend Leave:</span> <b>01 day</b> will be deducted from Days Since Last Leave upon return. Last Normal Leave date will NOT reset.`;
        } else {
            dom.previewLeaveNote.innerHTML = `${svgIcon("calendar", "svg-sm t-orange")} Stays On Board on Departure Day (out at 1630). Auto switches to Weekend Leave on First Leave Day, and alerts at 0730 on Reporting Date. Does NOT reset Normal Leave count.`;
        }
    } else if (isDaysLeave) {
        dom.previewLeaveEndLabel.textContent = "Days Leave End Date (1 Day):";
        dom.previewTravelShipLabel.textContent = "Travel to Ship (Auto Return After):";
        dom.previewLeaveNote.innerHTML = `${svgIcon("calendar", "svg-sm t-indigo")} <span class="t-indigo-soft fw-semi">Days Leave (1 Day + Travel Days):</span> <b>01 day</b> will be deducted from previous Normal Leave days count upon return (resets to normal after next Normal Leave).`;
    } else {
        dom.previewLeaveEndLabel.textContent = "Leave End Date (Count Starts From):";
        dom.previewTravelShipLabel.textContent = "Travel to Ship (Auto Return After):";
        dom.previewLeaveNote.innerHTML = `${svgIcon("info", "svg-sm t-sky")} Future dates stay in current status until Travel to Home date, then switch to On Leave automatically.`;
    }

    if (!startStr || isNaN(days) || days < 1) {
        dom.previewTravelHome.textContent = "-";
        dom.previewLastLeaveDay.textContent = "-";
        dom.previewTravelShip.textContent = "-";
        return;
    }

    if (isWeekend) {
        dom.previewTravelHome.textContent = `${addDaysToDateStr(startStr, -1)} at 1630`;
        dom.previewLastLeaveDay.textContent = addDaysToDateStr(startStr, days - 1);
        dom.previewTravelShip.textContent = `${addDaysToDateStr(startStr, days)} by 0730`;
    } else if (isSick) {
        dom.previewTravelHome.textContent = "-";
        dom.previewLastLeaveDay.textContent = addDaysToDateStr(startStr, days - 1);
        dom.previewTravelShip.textContent = addDaysToDateStr(startStr, days);
    } else {
        dom.previewTravelHome.textContent = addDaysToDateStr(startStr, -1);
        dom.previewLastLeaveDay.textContent = addDaysToDateStr(startStr, days - 1);
        dom.previewTravelShip.textContent = addDaysToDateStr(startStr, days);
    }
}

async function handleLeaveFormSubmit(e) {
    e.preventDefault();
    const personId = dom.leavePersonSelect.value;
    const leaveType = dom.leaveTypeSelect.value;
    const isDaysLeave = leaveType === "Days Leave";
    const isTravelLeave = leaveType === "On Leave" || isDaysLeave;
    const isSick = leaveType === "Sick Leave";
    const startStr = dom.calcLeaveStart.value;
    const days = isDaysLeave ? 1 : parseInt(dom.calcLeaveDays.value, 10);
    if (!personId || !startStr || isNaN(days) || days < 1) return;

    const person = personnelData.find(item => item.id === personId);
    const todayStr = getLocalTodayStr();
    const newEndDate = addDaysToDateStr(startStr, days - 1);
    const newReportDate = addDaysToDateStr(startStr, days);

    if (person) {
        const todayState = getEffectiveState(person, todayStr);
        if (isExtendSickMode && isSick) {
            const prevDays = parseInt(person.leaveDays, 10) || 1;
            if (days <= prevDays) {
                alert(`New total sick days (${days}) must be greater than existing sick days (${prevDays}).`);
                return;
            }
            if (!confirm(`Extend Sick Leave for ${person.rank} ${person.fullName}?\n\nStart: ${startStr}\nTotal Days: ${days}\nLast Day: ${newEndDate}\nNew Reporting Date: ${newReportDate}`)) return;
        } else if (isLeaveStatus(todayState.effStatus)) {
            if (!confirm(`${person.rank} ${person.fullName} is currently on ${todayState.effStatus.toUpperCase()}. Overwrite active leave dates?`)) return;
        } else if (todayState.isScheduledLeave) {
            if (!confirm(`${person.rank} ${person.fullName} already has a scheduled ${todayState.scheduledLeaveType}. Replace it?`)) return;
        }
    }

    dom.saveLeaveBtn.disabled = true;
    dom.saveLeaveBtn.textContent = "Saving...";

    try {
        const travelHomeVal = isTravelLeave ? addDaysToDateStr(startStr, -1) : "";
        const travelShipVal = isTravelLeave ? addDaysToDateStr(startStr, days) : "";
        const effectiveStartForStatus = isTravelLeave ? travelHomeVal : startStr;
        const isFutureSchedule = effectiveStartForStatus > todayStr;

        let basePreLeave = "On Board";
        if (person) {
            const todayState = getEffectiveState(person, todayStr);
            if (todayState.effStatus === "Temp Attached") {
                basePreLeave = "Temp Attached";
            } else if (isLeaveStatus(todayState.effStatus)) {
                basePreLeave = person.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board";
            }
        }

        const updatePayload = {
            status: isFutureSchedule ? basePreLeave : leaveType,
            scheduledLeaveType: isFutureSchedule ? leaveType : "",
            travelHomeDate: travelHomeVal,
            leaveStartDate: startStr,
            leaveDays: days,
            travelingDate: travelShipVal,
            preLeaveStatus: basePreLeave
        };

        if (person) {
            const todayState = getEffectiveState(person, todayStr);
            if (todayState.isAutoReturned) {
                if (todayState.effLastReturned) {
                    updatePayload.lastReturnedDate = todayState.effLastReturned;
                }
                updatePayload.weekendDeductionDays = todayState.effDeduction;
            } else if (person.status === "Days Leave") {
                const prevTravelShip = getTravelShipDate(person);
                if (prevTravelShip && todayStr >= prevTravelShip) {
                    updatePayload.weekendDeductionDays = getStoredDeduction(person) + 1;
                }
            } else if (person.status === "Weekend Leave") {
                const prevLeaveEnd = getLeaveEndDate(person);
                const prevDays = parseInt(person.leaveDays, 10) || 0;
                if (prevLeaveEnd && todayStr >= prevLeaveEnd && prevDays >= 3) {
                    updatePayload.weekendDeductionDays = getStoredDeduction(person) + 1;
                }
            } else if (person.status === "On Leave") {
                const prevLeaveEnd = getLeaveEndDate(person);
                if (prevLeaveEnd && prevLeaveEnd < todayStr && startStr > prevLeaveEnd) {
                    updatePayload.lastReturnedDate = prevLeaveEnd;
                    updatePayload.weekendDeductionDays = 0;
                }
            }
        }

        await updateDoc(doc(db, COLLECTION_NAME, personId), updatePayload);
        resetAllFilters();
        closeAddLeaveModal();
    } catch (err) {
        console.error("Save Leave Error:", err);
        alert("Failed to save leave record: " + err.message);
    } finally {
        dom.saveLeaveBtn.disabled = false;
        dom.saveLeaveBtn.textContent = "Confirm & Save Leave";
    }
}

// =========================================
// Add / Edit Personnel Modal
// =========================================
function clearCustomRankOption() {
    dom.rank.querySelectorAll('option[data-custom="true"]').forEach(opt => opt.remove());
}

function openModal() {
    clearCustomRankOption();
    dom.personForm.reset();
    dom.docId.value = "";
    dom.preLeaveStatusInput.value = "";
    dom.weekendDeductionDays.value = 0;
    dom.leaveDaysInput.readOnly = false;
    dom.modalTitle.textContent = "Add Personnel Record";
    toggleFormFields(false);
    dom.personModal.classList.remove("hidden");
}

function closeModal() {
    dom.personModal.classList.add("hidden");
}

function autoCalcEditLeaveDates() {
    const status = dom.status.value;
    const isDaysLeave = status === "Days Leave";
    const startStr = dom.leaveStartDate.value;
    const days = isDaysLeave ? 1 : parseInt(dom.leaveDaysInput.value, 10);

    if (status === "Sick Leave" || status === "Weekend Leave") {
        const isWeekend = status === "Weekend Leave";
        if (!startStr || isNaN(days) || days < 1) {
            dom.editNonTravelDepart.textContent = "-";
            dom.editNonTravelEndDate.textContent = "-";
            dom.editNonTravelReportDate.textContent = "-";
            dom.editWeekendDeductBadge.classList.add("hidden");
            return;
        }
        if (isWeekend) {
            dom.editNonTravelDepart.textContent = `${addDaysToDateStr(startStr, -1)} at 1630`;
            dom.editNonTravelEndDate.textContent = addDaysToDateStr(startStr, days - 1);
            dom.editNonTravelReportDate.textContent = `${addDaysToDateStr(startStr, days)} by 0730`;
            dom.editWeekendDeductBadge.classList.toggle("hidden", days < 3);
        } else {
            dom.editNonTravelEndDate.textContent = addDaysToDateStr(startStr, days - 1);
            dom.editNonTravelReportDate.textContent = addDaysToDateStr(startStr, days);
            dom.editWeekendDeductBadge.classList.add("hidden");
        }
    } else {
        if (!startStr || isNaN(days) || days < 1) return;
        dom.travelHomeDate.value = addDaysToDateStr(startStr, -1);
        dom.travelingDate.value = addDaysToDateStr(startStr, days);
    }
}

function toggleFormFields(fromUserChange = false) {
    const status = dom.status.value;
    const isNormalLeave = status === "On Leave";
    const isDaysLeave = status === "Days Leave";
    const isSickLeave = status === "Sick Leave";
    const isWeekendLeave = status === "Weekend Leave";
    const isTravelLeave = isNormalLeave || isDaysLeave;
    const isNonTravelLeave = isSickLeave || isWeekendLeave;
    const isAnyLeave = isTravelLeave || isNonTravelLeave;

    dom.leaveFields.classList.toggle("hidden", !isAnyLeave);
    dom.travelHomeFieldWrap.classList.toggle("hidden", isNonTravelLeave);
    dom.travelShipFieldWrap.classList.toggle("hidden", isNonTravelLeave);
    dom.nonTravelPreviewWrap.classList.toggle("hidden", !isNonTravelLeave);
    dom.leaveGridContainer.classList.toggle("is-two-col", isNonTravelLeave);

    dom.editLeaveStartLabel.textContent = isWeekendLeave
        ? "First Leave Day (Sat) *"
        : "Leave Start *";

    if (isDaysLeave) {
        dom.leaveDaysInput.value = 1;
        dom.leaveDaysInput.readOnly = true;
    } else {
        dom.leaveDaysInput.readOnly = false;
    }

    if (isNonTravelLeave) {
        dom.nonTravelPreviewWrap.classList.toggle("preview-box--orange", isWeekendLeave);
        dom.nonTravelPreviewWrap.classList.toggle("preview-box--cyan", isSickLeave);
        dom.editNonTravelDepartRow.classList.toggle("hidden", !isWeekendLeave);
        dom.editNonTravelEndLabel.textContent = isWeekendLeave
            ? "Weekend Leave End Date:"
            : "Sick Leave End Date:";
        dom.editNonTravelReportLabel.textContent = isWeekendLeave
            ? "Report On Board (0730):"
            : "Due to Report On Board:";
    }

    if (isWeekendLeave && fromUserChange && !dom.leaveDaysInput.value) {
        dom.leaveDaysInput.value = 2;
    }

    dom.attachFields.classList.toggle("hidden", status !== "Temp Attached");
    dom.onBoardFields.classList.toggle("hidden", isNormalLeave);

    dom.leaveStartDate.required = isAnyLeave;
    dom.leaveDaysInput.required = isAnyLeave;

    if (isNonTravelLeave || (isTravelLeave && fromUserChange)) {
        autoCalcEditLeaveDates();
    }
}

function editPerson(id) {
    const p = personnelData.find(item => item.id === id);
    if (!p) return;

    clearCustomRankOption();
    const { effStatus, effLastReturned, effDeduction, isAutoReturned } = getEffectiveState(p, getLocalTodayStr());
    const rankVal = (p.rank || "").toUpperCase();

    if (rankVal && !Array.from(dom.rank.options).some(opt => opt.value === rankVal)) {
        const customOpt = document.createElement("option");
        customOpt.value = rankVal;
        customOpt.text = `${rankVal} (EXISTING)`;
        customOpt.dataset.custom = "true";
        dom.rank.appendChild(customOpt);
    }

    let basePreLeave = "On Board";
    if (isAutoReturned) {
        basePreLeave = effStatus === "Temp Attached" ? "Temp Attached" : "On Board";
    } else if (isLeaveStatus(p.status)) {
        basePreLeave = p.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board";
    } else if (p.status === "Temp Attached") {
        basePreLeave = "Temp Attached";
    }

    dom.docId.value = p.id;
    dom.preLeaveStatusInput.value = basePreLeave;
    dom.officialNo.value = (p.officialNo || "").toUpperCase();
    dom.rank.value = rankVal;
    dom.fullName.value = (p.fullName || "").toUpperCase();
    dom.status.value = isAutoReturned ? effStatus : (p.status || "On Board");
    dom.travelHomeDate.value = isAutoReturned ? "" : (p.travelHomeDate || "");
    dom.leaveStartDate.value = isAutoReturned ? "" : (p.leaveStartDate || "");
    dom.leaveDaysInput.value = isAutoReturned ? "" : (p.leaveDays || "");
    dom.travelingDate.value = isAutoReturned ? "" : (p.travelingDate || "");
    dom.attachedBase.value = (p.attachedBase || "").toUpperCase();
    dom.attachDate.value = p.attachDate || "";
    dom.lastReturnedDate.value = isAutoReturned ? effLastReturned : (p.lastReturnedDate || "");
    dom.weekendDeductionDays.value = isAutoReturned ? effDeduction : getStoredDeduction(p);
    dom.modalTitle.textContent = "Edit Personnel Record";
    toggleFormFields(false);
    dom.personModal.classList.remove("hidden");
}

async function handlePersonFormSubmit(e) {
    e.preventDefault();
    const docId = dom.docId.value;
    const officialNo = dom.officialNo.value.trim().toUpperCase();
    const fullName = dom.fullName.value.trim().toUpperCase();
    const rankVal = dom.rank.value.trim().toUpperCase();
    const status = dom.status.value;

    if (!officialNo || !fullName || !rankVal) {
        alert("Please fill in Official Number, Rank/Rate, and Name with Initials.");
        return;
    }

    const isNormalLeave = status === "On Leave";
    const isDaysLeave = status === "Days Leave";
    const isSickLeave = status === "Sick Leave";
    const isWeekendLeave = status === "Weekend Leave";
    const isTravelLeave = isNormalLeave || isDaysLeave;
    const isAnyLeave = isTravelLeave || isSickLeave || isWeekendLeave;

    const duplicate = personnelData.find(p => (p.officialNo || "").trim().toUpperCase() === officialNo && p.id !== docId);
    if (duplicate) {
        alert(`Official Number "${officialNo}" already exists (${duplicate.rank} ${duplicate.fullName}).`);
        return;
    }

    const leaveStart = dom.leaveStartDate.value;
    const leaveDaysNum = isDaysLeave ? 1 : parseInt(dom.leaveDaysInput.value, 10);
    let travelHome = dom.travelHomeDate.value;
    let travelShip = dom.travelingDate.value;

    if (isTravelLeave && leaveStart && !isNaN(leaveDaysNum) && leaveDaysNum >= 1) {
        if (!travelHome) travelHome = addDaysToDateStr(leaveStart, -1);
        if (!travelShip) travelShip = addDaysToDateStr(leaveStart, leaveDaysNum);
        const leaveEnd = addDaysToDateStr(leaveStart, leaveDaysNum - 1);
        if (travelHome > leaveStart || travelShip < leaveEnd) {
            alert("Travel to Home must be on or before Leave Start, and Travel to Ship must be on or after Leave End.");
            return;
        }
    }

    let lastReturnedVal = dom.lastReturnedDate.value;
    let deductionVal = Math.max(0, parseInt(dom.weekendDeductionDays.value, 10) || 0);
    const todayStr = getLocalTodayStr();

    const existingPerson = docId ? personnelData.find(item => item.id === docId) : null;

    if (existingPerson && (isSickLeave || isWeekendLeave || isDaysLeave)) {
        if (existingPerson.status === "On Leave") {
            const prevLeaveEnd = getLeaveEndDate(existingPerson);
            if (prevLeaveEnd && prevLeaveEnd < todayStr && leaveStart > prevLeaveEnd && lastReturnedVal === (existingPerson.lastReturnedDate || "")) {
                lastReturnedVal = prevLeaveEnd;
                deductionVal = 0;
            }
        }
    }

    const preLeaveStatus = dom.preLeaveStatusInput.value || "On Board";
    const keepAttachInfo = status === "Temp Attached" || (isAnyLeave && preLeaveStatus === "Temp Attached");

    const data = {
        officialNo,
        rank: rankVal,
        fullName,
        status,
        scheduledLeaveType: "",
        travelHomeDate: isTravelLeave ? travelHome : "",
        leaveStartDate: isAnyLeave ? leaveStart : "",
        leaveDays: (isAnyLeave && !isNaN(leaveDaysNum) && leaveDaysNum >= 1) ? leaveDaysNum : "",
        travelingDate: isTravelLeave ? travelShip : "",
        preLeaveStatus: isAnyLeave ? preLeaveStatus : "",
        attachedBase: keepAttachInfo ? dom.attachedBase.value.trim().toUpperCase() : "",
        attachDate: keepAttachInfo ? dom.attachDate.value : "",
        lastReturnedDate: lastReturnedVal,
        weekendDeductionDays: deductionVal
    };

    dom.savePersonBtn.disabled = true;
    dom.savePersonBtn.textContent = "Saving...";

   try {
        // 1. Temp Attached ඉඳන් On Board වෙනවා නම් History එකට දාන්න
        if (existingPerson && existingPerson.status === "Temp Attached" && status === "On Board") {
            const histEntry = buildHistoryEntryFromPerson(existingPerson, "Temp Attached", todayStr);
            if (histEntry) await saveHistoryEntryToFirestore(histEntry);
        }

        // 2. Leave එකක ඉඳන් On Board (හෝ Temp Attached) වලට Manual මාරු කරනවා නම්, ඒ Leave එකත් History එකට දාන්න
        if (existingPerson && isLeaveStatus(existingPerson.status) && !isAnyLeave) {
            const actualEnd = existingPerson.leaveStartDate && existingPerson.leaveStartDate <= todayStr
                ? (getLeaveEndDate(existingPerson) && getLeaveEndDate(existingPerson) < todayStr ? getLeaveEndDate(existingPerson) : todayStr)
                : "";
            if (actualEnd) {
                const histEntry = buildHistoryEntryFromPerson(existingPerson, existingPerson.status, actualEnd);
                if (histEntry) await saveHistoryEntryToFirestore(histEntry);
            }
        }

        if (docId) {
            await updateDoc(doc(db, COLLECTION_NAME, docId), data);
        } else {
            await addDoc(collection(db, COLLECTION_NAME), data);
        }
        resetAllFilters();
        closeModal();
    } catch (err) {
        console.error("Save Record Error:", err);
        alert("Failed to save personnel record: " + err.message);
    } finally {
        dom.savePersonBtn.disabled = false;
        dom.savePersonBtn.textContent = "Save Record";
    }
}
// =========================================
// Return Confirmation & Delete Actions
// =========================================
async function markReturned(id, leaveEndDate) {
    const person = personnelData.find(item => item.id === id);
    const refDate = getActiveRefDate();
    const todayStr = getLocalTodayStr();
    const restoredStatus = (person && person.preLeaveStatus === "Temp Attached") ? "Temp Attached" : "On Board";
    const dateWarn = refDate !== todayStr ? `\n\nNote: Reference Date is ${refDate} (Today is ${todayStr}).` : "";

    if (person && !confirm(`Confirm ${person.rank} ${person.fullName} returned to ${restoredStatus}?${dateWarn}`)) {
        return;
    }

    const payload = {
        status: restoredStatus,
        lastReturnedDate: leaveEndDate || refDate,
        weekendDeductionDays: 0,
        travelHomeDate: "",
        leaveStartDate: "",
        leaveDays: "",
        travelingDate: "",
        preLeaveStatus: "",
        scheduledLeaveType: ""
    };
    if (restoredStatus !== "Temp Attached") {
        payload.attachedBase = "";
        payload.attachDate = "";
    }

    try {
        if (person) {
            const histEntry = buildHistoryEntryFromPerson(person, "On Leave", leaveEndDate || refDate);
            if (histEntry) await saveHistoryEntryToFirestore(histEntry);
        }
        await updateDoc(doc(db, COLLECTION_NAME, id), payload);
    } catch (err) {
        console.error("Mark Returned Error:", err);
        alert("Failed to update return status: " + err.message);
    }
}

async function markDaysReturned(id) {
    const person = personnelData.find(item => item.id === id);
    if (!person) return;

    const refDate = getActiveRefDate();
    const todayStr = getLocalTodayStr();
    const restoredStatus = person.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board";
    const newTotalDeduct = getStoredDeduction(person) + 1;
    const dateWarn = refDate !== todayStr ? `\n\nNote: Reference Date is ${refDate} (Today is ${todayStr}).` : "";

    if (!confirm(`Confirm ${person.rank} ${person.fullName} returned from Days Leave to ${restoredStatus}?\n\nDays Leave: 01 day deducted from previous Normal Leave count (Total deduction: -${newTotalDeduct}).${dateWarn}`)) {
        return;
    }

    const payload = {
        status: restoredStatus,
        weekendDeductionDays: newTotalDeduct,
        travelHomeDate: "",
        leaveStartDate: "",
        leaveDays: "",
        travelingDate: "",
        preLeaveStatus: "",
        scheduledLeaveType: ""
    };
    if (restoredStatus !== "Temp Attached") {
        payload.attachedBase = "";
        payload.attachDate = "";
    }

    try {
        const histEntry = buildHistoryEntryFromPerson(person, "Days Leave", person.leaveStartDate || refDate);
        if (histEntry) await saveHistoryEntryToFirestore(histEntry);
        await updateDoc(doc(db, COLLECTION_NAME, id), payload);
    } catch (err) {
        console.error("Mark Days Returned Error:", err);
        alert("Failed to update days leave return status: " + err.message);
    }
}

async function confirmSickReturned(id) {
    const person = personnelData.find(item => item.id === id);
    const refDate = getActiveRefDate();
    const todayStr = getLocalTodayStr();
    const restoredStatus = (person && person.preLeaveStatus === "Temp Attached") ? "Temp Attached" : "On Board";
    const dateWarn = refDate !== todayStr ? `\n\nNote: Reference Date is ${refDate} (Today is ${todayStr}).` : "";

    if (person && !confirm(`Confirm ${person.rank} ${person.fullName} reported back from Sick Leave to ${restoredStatus}?${dateWarn}`)) {
        return;
    }

    try {
        if (person) {
            const histEntry = buildHistoryEntryFromPerson(person, "Sick Leave", getLeaveEndDate(person) || refDate);
            if (histEntry) await saveHistoryEntryToFirestore(histEntry);
        }
        await updateDoc(doc(db, COLLECTION_NAME, id), {
            status: restoredStatus,
            travelHomeDate: "",
            leaveStartDate: "",
            leaveDays: "",
            travelingDate: "",
            preLeaveStatus: "",
            scheduledLeaveType: ""
        });
    } catch (err) {
        console.error("Confirm Sick Return Error:", err);
        alert("Failed to confirm sick leave return: " + err.message);
    }
}

async function confirmWeekendReturned(id) {
    const person = personnelData.find(item => item.id === id);
    if (!person) return;

    const refDate = getActiveRefDate();
    const todayStr = getLocalTodayStr();
    const restoredStatus = person.preLeaveStatus === "Temp Attached" ? "Temp Attached" : "On Board";
    const wkDays = parseInt(person.leaveDays, 10) || 0;
    const addDeduct = wkDays >= 3 ? 1 : 0;
    const newTotalDeduct = getStoredDeduction(person) + addDeduct;
    const deductInfo = addDeduct > 0 ? `\n\n3+ Day Weekend Leave: 01 day deducted (Total deduction: -${newTotalDeduct}).` : "";
    const dateWarn = refDate !== todayStr ? `\n\nNote: Reference Date is ${refDate} (Today is ${todayStr}).` : "";

    if (!confirm(`Confirm ${person.rank} ${person.fullName} reported back from Weekend Leave (0730) to ${restoredStatus}?${deductInfo}${dateWarn}`)) {
        return;
    }

    try {
        const histEntry = buildHistoryEntryFromPerson(person, "Weekend Leave", getLeaveEndDate(person) || refDate);
        if (histEntry) await saveHistoryEntryToFirestore(histEntry);
        await updateDoc(doc(db, COLLECTION_NAME, id), {
            status: restoredStatus,
            weekendDeductionDays: newTotalDeduct,
            travelHomeDate: "",
            leaveStartDate: "",
            leaveDays: "",
            travelingDate: "",
            preLeaveStatus: "",
            scheduledLeaveType: ""
        });
    } catch (err) {
        console.error("Confirm Weekend Return Error:", err);
        alert("Failed to confirm weekend leave return: " + err.message);
    }
}

async function deletePerson(id) {
    if (!confirm("Are you sure you want to delete this record?")) return;
    try {
        await deleteDoc(doc(db, COLLECTION_NAME, id));
    } catch (err) {
        console.error("Delete Record Error:", err);
        alert("Failed to delete record: " + err.message);
    }
}

// =========================================
// JSON & CSV Import / Export
// =========================================
function parseCSVLine(line) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') { inQuotes = !inQuotes; }
        else if (ch === "," && !inQuotes) { out.push(cur.trim()); cur = ""; }
        else { cur += ch; }
    }
    out.push(cur.trim());
    return out;
}

async function handleCSVImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const text = await file.text();
        let records = [];

        if (file.name.toLowerCase().endsWith(".json")) {
            const parsed = JSON.parse(text);
            const rawList = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.records) ? parsed.records : []);
            records = rawList.map(r => ({
                officialNo: (r.officialNo || "").trim().toUpperCase(),
                rank: (r.rank || "").trim().toUpperCase(),
                fullName: (r.fullName || "").trim().toUpperCase(),
                status: r.status || "On Board",
                scheduledLeaveType: r.scheduledLeaveType || "",
                lastReturnedDate: r.lastReturnedDate || "",
                leaveStartDate: r.leaveStartDate || "",
                leaveDays: r.leaveDays || "",
                travelHomeDate: r.travelHomeDate || "",
                travelingDate: r.travelingDate || "",
                attachedBase: (r.attachedBase || "").trim().toUpperCase(),
                attachDate: r.attachDate || "",
                weekendDeductionDays: parseInt(r.weekendDeductionDays, 10) || 0,
                preLeaveStatus: r.preLeaveStatus || ""
            })).filter(r => r.officialNo);
        } else {
            const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
            if (lines.length < 2) {
                alert("CSV file is empty.");
                return;
            }

            for (let i = 1; i < lines.length; i++) {
                const cols = parseCSVLine(lines[i]);
                if (cols.length < 4 || !cols[0]) continue;

                const rawStatus = (cols[3] || "").toUpperCase();
                let status = "On Board";
                if (rawStatus.includes("SICK")) status = "Sick Leave";
                else if (rawStatus.includes("WEEKEND")) status = "Weekend Leave";
                else if (rawStatus.includes("DAYS")) status = "Days Leave";
                else if (rawStatus.includes("LEAVE")) status = "On Leave";
                else if (rawStatus.includes("ATTACH")) status = "Temp Attached";

                const isTravel = isTravelLeaveStatus(status);
                const isAnyLeave = isLeaveStatus(status);
                const leaveStart = cols[5] || "";
                const leaveDaysNum = status === "Days Leave" ? 1 : parseInt(cols[6], 10);
                const rawTravelCol = (cols[7] || "").split(" ")[0] || "";
                const travelHome = isTravel && leaveStart ? addDaysToDateStr(leaveStart, -1) : "";
                const travelShip = isTravel
                    ? (rawTravelCol || (leaveStart && !isNaN(leaveDaysNum) ? addDaysToDateStr(leaveStart, leaveDaysNum) : ""))
                    : "";

                const rawDeduct = cols[11] ? Math.abs(parseInt(cols[11], 10)) : 0;
                const weekendDeductionDays = !isNaN(rawDeduct) && rawDeduct > 0 ? rawDeduct : 0;

                records.push({
                    officialNo: cols[0].toUpperCase(),
                    rank: (cols[1] || "").toUpperCase(),
                    fullName: (cols[2] || "").toUpperCase(),
                    status,
                    scheduledLeaveType: "",
                    lastReturnedDate: (status === "On Board" || status === "Temp Attached") ? (cols[4] || "") : "",
                    leaveStartDate: isAnyLeave ? leaveStart : "",
                    leaveDays: (isAnyLeave && !isNaN(leaveDaysNum) && leaveDaysNum >= 1) ? leaveDaysNum : "",
                    travelHomeDate: travelHome,
                    travelingDate: travelShip,
                    attachedBase: status === "Temp Attached" ? (cols[8] || "").toUpperCase() : "",
                    attachDate: status === "Temp Attached" ? (cols[9] || "") : "",
                    weekendDeductionDays,
                    preLeaveStatus: isAnyLeave ? "On Board" : ""
                });
            }
        }

        if (records.length === 0) {
            alert("No valid personnel records found in file.");
            return;
        }

        const existingOffNos = new Set(
            personnelData.map(p => (p.officialNo || "").trim().toUpperCase())
        );
        const newRecords = records.filter(r => !existingOffNos.has(r.officialNo));

        if (newRecords.length === 0) {
            alert("All records in this file already exist in Firebase (matched by Official Number).");
            return;
        }

        if (!confirm(`Import ${newRecords.length} new personnel records into Firebase Firestore?\n(${records.length - newRecords.length} existing Official Numbers will be skipped.)`)) {
            return;
        }

        setSyncIndicator("syncing");
        const colRef = collection(db, COLLECTION_NAME);
        const CHUNK_SIZE = 450;

        for (let i = 0; i < newRecords.length; i += CHUNK_SIZE) {
            const batch = writeBatch(db);
            const chunk = newRecords.slice(i, i + CHUNK_SIZE);
            for (const rec of chunk) {
                const newDocRef = doc(colRef);
                batch.set(newDocRef, rec);
            }
            await batch.commit();
        }

        alert(`Import complete! Added ${newRecords.length} new records to Firebase.`);
    } catch (err) {
        console.error("Import Error:", err);
        alert("Import failed: " + err.message);
    } finally {
        setSyncIndicator("synced");
        event.target.value = "";
    }
}

function exportToCSV() {
    const refDate = getActiveRefDate();
    const headers = [
        "OFFICIAL NO", "RANK / RATE", "NAME", "STATUS", "REPORTED / LEAVE END",
        "LEAVE START", "LEAVE DAYS", "TRAVEL / REPORT DATE", "ATTACHED BASE",
        "ATTACH DATE", "DAYS SINCE LEAVE", "LEAVE DEDUCTION", "SCHEDULED / NOTE"
    ];

    const rows = personnelData.map(p => {
        const {
            effStatus, effLastReturned, effDeduction, leaveEnd, travelShip,
            sickReturnDate, weekendReturnDate, weekendDepartDate,
            isScheduledLeave, scheduledLeaveType, isSickReportToday, isWeekendReportToday
        } = getEffectiveState(p, refDate);

        const dateCol = (effStatus === "On Board" || effStatus === "Temp Attached") ? effLastReturned : leaveEnd;
        let daysCol = "";
        let deductCol = "";
        if ((effStatus === "On Board" || effStatus === "Temp Attached") && effLastReturned) {
            const rawDays = getDaysDifference(effLastReturned, refDate);
            if (rawDays !== null && rawDays >= 0) {
                daysCol = Math.max(0, rawDays - effDeduction);
            }
            if (effDeduction > 0) deductCol = `-${effDeduction}`;
        }

        let travelReportCol = "";
        if (effStatus === "On Leave" || effStatus === "Days Leave") travelReportCol = travelShip;
        else if (effStatus === "Sick Leave") travelReportCol = sickReturnDate;
        else if (effStatus === "Weekend Leave") travelReportCol = `${weekendReturnDate} 0730`;
        else if (isSickReportToday) travelReportCol = `${sickReturnDate} (DUE TODAY)`;
        else if (isWeekendReportToday) travelReportCol = `${weekendReturnDate} 0730 (DUE TODAY)`;

        let noteCol = "";
        if (isScheduledLeave) {
            noteCol = scheduledLeaveType === "Weekend Leave"
                ? `Weekend Leave: ${p.leaveStartDate} (${p.leaveDays}D, Out ${weekendDepartDate} 1630)`
                : `${scheduledLeaveType}: ${p.leaveStartDate} (${p.leaveDays}D)`;
        } else if (isSickReportToday) {
            noteCol = "SICK LEAVE ENDED - REPORT TODAY";
        } else if (isWeekendReportToday) {
            noteCol = "WEEKEND LEAVE ENDED - REPORT BY 0730";
        }

        const isOnAnyLeave = isLeaveStatus(effStatus);
        return [
            (p.officialNo || "").toUpperCase(),
            (p.rank || "").toUpperCase(),
            (p.fullName || "").toUpperCase(),
            effStatus.toUpperCase(),
            dateCol,
            isOnAnyLeave ? (p.leaveStartDate || "") : "",
            isOnAnyLeave ? (p.leaveDays || "") : "",
            travelReportCol,
            effStatus === "Temp Attached" ? (p.attachedBase || "").toUpperCase() : "",
            effStatus === "Temp Attached" ? (p.attachDate || "") : "",
            daysCol,
            deductCol,
            noteCol
        ];
    });

    const csvBody = [headers, ...rows]
        .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob(["\uFEFF" + csvBody], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `SLNS_RANARISI_HARD-LINE_${refDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// =========================================
// Auth & Firebase Lifecycle
// =========================================
onAuthStateChanged(auth, (user) => {
    dom.authLoader.classList.add("hidden");
    if (user) {
        dom.loginScreen.classList.add("hidden");
        dom.appContainer.classList.remove("hidden");
        startFirestoreRealtimeSync();
    } else {
        stopFirestoreRealtimeSync();
        personnelData = [];
        firebaseHistoryData = [];
        driveArchiveCache = {};
        enrichedCache = [];
        currentDayCategoryFilter = "ALL";
        isExtendSickMode = false;

        dom.loginForm.reset();
        dom.loginError.classList.add("hidden");
        dom.statusFilter.value = "ALL";
        dom.searchInput.value = "";
        updateFilterUI();
        dom.personnelTableBody.innerHTML = "";
        dom.travelingList.innerHTML = "";
        dom.travelAlertSection.classList.add("hidden");
        closeModal();
        closeAddLeaveModal();
        closeQuickEditModal();
        dom.settingsModal.classList.add("hidden");

        dom.appContainer.classList.add("hidden");
        dom.loginScreen.classList.remove("hidden");
    }
});

// =========================================
// Event Listeners Initialization
// =========================================
dom.referenceDate.value = getLocalTodayStr();
dom.mvMonthPicker.value = getLocalCurrentMonthStr();

dom.loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = dom.loginEmail.value.trim();
    const pass = dom.loginPassword.value;
    dom.loginError.classList.add("hidden");
    dom.loginSubmitBtn.disabled = true;
    dom.loginSubmitBtn.textContent = "Signing In...";
    try {
        await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
        dom.loginError.textContent = "Invalid email or password.";
        dom.loginError.classList.remove("hidden");
    } finally {
        dom.loginSubmitBtn.disabled = false;
        dom.loginSubmitBtn.textContent = "Sign In";
    }
});

dom.referenceDate.addEventListener("change", () => {
    getActiveRefDate();
    recomputeAndRender();
});

dom.toggleMonthlyViewBtn.addEventListener("click", toggleMonthlyView);
dom.addLeaveBtn.addEventListener("click", openAddLeaveModal);
dom.addPersonnelBtn.addEventListener("click", openModal);

if (dom.syncDriveBtn) {
    dom.syncDriveBtn.addEventListener("click", async () => {
        recomputeAndRender();
        await reconcileAutoTransitionsToFirestore();
        await archiveOldHistoryToDrive(false);
        if (isMonthlyViewActive) {
            driveArchiveCache = {};
            await renderMonthlyTimeline();
        }
        setSyncIndicator("synced");
    });
}

// Settings Modal Listeners
if (dom.settingsBtn) {
    dom.settingsBtn.addEventListener("click", () => {
        dom.driveScriptUrlInput.value = driveScriptUrl;
        dom.settingsStatusMsg.textContent = "";
        dom.settingsModal.classList.remove("hidden");
    });
}
dom.closeSettingsModalBtn.addEventListener("click", () => dom.settingsModal.classList.add("hidden"));
dom.cancelSettingsBtn.addEventListener("click", () => dom.settingsModal.classList.add("hidden"));
dom.settingsModal.addEventListener("click", (e) => {
    if (e.target === dom.settingsModal) dom.settingsModal.classList.add("hidden");
});

dom.testDriveUrlBtn.addEventListener("click", async () => {
    const testUrl = dom.driveScriptUrlInput.value.trim();
    if (!testUrl) return;
    dom.settingsStatusMsg.textContent = "Testing connection to Google Drive Apps Script...";
    dom.settingsStatusMsg.className = "fs-xs t-amber";
    try {
        const resp = await fetch(`${testUrl}?action=ping`);
        const data = await resp.json();
        if (data && data.ok) {
            dom.settingsStatusMsg.textContent = `Connected: ${data.message}`;
            dom.settingsStatusMsg.className = "fs-xs t-emerald";
        } else {
            throw new Error(data.error || "Unexpected response");
        }
    } catch (err) {
        dom.settingsStatusMsg.textContent = `Connection failed: ${err.message}`;
        dom.settingsStatusMsg.className = "fs-xs t-rose";
    }
});

dom.runArchiveNowBtn.addEventListener("click", async () => {
    dom.settingsStatusMsg.textContent = "Archiving records older than 2 months to Google Drive...";
    dom.settingsStatusMsg.className = "fs-xs t-amber";
    try {
        const res = await archiveOldHistoryToDrive(true);
        dom.settingsStatusMsg.textContent = `Archive complete! Moved ${res.moved} old record(s) to Google Drive.`;
        dom.settingsStatusMsg.className = "fs-xs t-emerald";
    } catch (err) {
        dom.settingsStatusMsg.textContent = `Archive failed: ${err.message}`;
        dom.settingsStatusMsg.className = "fs-xs t-rose";
    }
});

dom.settingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const newUrl = dom.driveScriptUrlInput.value.trim();
    if (!newUrl) return;
    dom.saveSettingsBtn.disabled = true;
    try {
        await setDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID), {
            scriptUrl: newUrl,
            updatedAt: new Date().toISOString()
        });
        driveScriptUrl = newUrl;
        driveArchiveCache = {};
        dom.settingsStatusMsg.textContent = "Google Apps Script URL saved!";
        dom.settingsStatusMsg.className = "fs-xs t-emerald";
    } catch (err) {
        dom.settingsStatusMsg.textContent = `Save failed: ${err.message}`;
        dom.settingsStatusMsg.className = "fs-xs t-rose";
    } finally {
        dom.saveSettingsBtn.disabled = false;
    }
});

// Monthly View Controls
dom.mvPrevMonthBtn.addEventListener("click", () => shiftMonthlyPicker(-1));
dom.mvNextMonthBtn.addEventListener("click", () => shiftMonthlyPicker(1));
dom.mvTodayMonthBtn.addEventListener("click", () => {
    dom.mvMonthPicker.value = getLocalCurrentMonthStr();
    renderMonthlyTimeline();
});
dom.mvMonthPicker.addEventListener("change", renderMonthlyTimeline);
dom.mvTypeFilter.addEventListener("change", renderMonthlyTimeline);
dom.mvSearchInput.addEventListener("input", renderMonthlyTimeline);

// Monthly Grid Cell Click Delegation
dom.mvTimelineBody.addEventListener("click", (e) => {
    const cell = e.target.closest("td[data-mv-action]");
    if (!cell) return;
    const { mvAction, personId, recordId, source, type, date } = cell.dataset;
    if (mvAction === "add") {
        openQuickEditForAdd(personId, date);
    } else if (mvAction === "edit") {
        openQuickEditForExisting(personId, recordId, source, type);
    }
});

// Quick-Edit Modal Listeners
dom.closeQeModalBtn.addEventListener("click", closeQuickEditModal);
dom.cancelQeBtn.addEventListener("click", closeQuickEditModal);
dom.quickEditModal.addEventListener("click", (e) => {
    if (e.target === dom.quickEditModal) closeQuickEditModal();
});
dom.qeEntryType.addEventListener("change", updateQuickEditPreview);
dom.qeStartDate.addEventListener("change", updateQuickEditPreview);
dom.qeDaysInput.addEventListener("input", updateQuickEditPreview);
dom.qeExtendBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        const addDays = parseInt(btn.dataset.extend, 10) || 1;
        const curDays = parseInt(dom.qeDaysInput.value, 10) || 1;
        dom.qeDaysInput.value = curDays + addDays;
        updateQuickEditPreview();
    });
});
dom.qeForm.addEventListener("submit", handleQuickEditSubmit);
dom.qeDeleteBtn.addEventListener("click", handleQuickEditDelete);
dom.qeEndDraftBtn.addEventListener("click", handleQuickEditEndDraftNow);

if (dom.importCsvBtn && dom.csvFileInput) {
    dom.importCsvBtn.addEventListener("click", () => dom.csvFileInput.click());
    dom.csvFileInput.addEventListener("change", handleCSVImport);
}
dom.exportCsvBtn.addEventListener("click", exportToCSV);
dom.printPdfBtn.addEventListener("click", () => {
    if (isMonthlyViewActive) {
        const mVal = dom.mvMonthPicker.value || getLocalCurrentMonthStr();
        dom.printRefDate.textContent = `${mVal} (Monthly Roster)`;
    } else {
        dom.printRefDate.textContent = getActiveRefDate();
    }
    window.print();
});
dom.logoutBtn.addEventListener("click", async () => {
    try {
        await signOut(auth);
    } catch (err) {
        console.error("Logout Error:", err);
        alert("Failed to sign out. Please try again.");
    }
});

// Category & Filter Listeners
dom.catCards.forEach(card => {
    card.addEventListener("click", () => filterByCategory(card.dataset.category));
});
dom.missingDateBtn.addEventListener("click", () => filterByCategory("MISSING"));
dom.resetFiltersBtn.addEventListener("click", resetAllFilters);
dom.statusFilter.addEventListener("change", onStatusFilterChange);
dom.searchInput.addEventListener("input", renderTableRows);

// Event Delegation for Table Actions
dom.personnelTableBody.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn || btn.disabled) return;
    const { action, id } = btn.dataset;
    if (action === "edit") {
        editPerson(id);
    } else if (action === "delete") {
        btn.disabled = true;
        try {
            await deletePerson(id);
        } finally {
            if (btn.isConnected) btn.disabled = false;
        }
    }
});

// Event Delegation for Alert Banner Actions
dom.travelingList.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn || btn.disabled) return;
    const { action, id, leaveEnd } = btn.dataset;
    if (action === "extend-sick") {
        openExtendSickModal(id);
        return;
    }

    btn.disabled = true;
    try {
        if (action === "mark-returned") await markReturned(id, leaveEnd);
        else if (action === "mark-days-returned") await markDaysReturned(id);
        else if (action === "confirm-sick") await confirmSickReturned(id);
        else if (action === "confirm-weekend") await confirmWeekendReturned(id);
    } finally {
        if (btn.isConnected) btn.disabled = false;
    }
});

// Leave Modal Listeners
dom.closeLeaveModalBtn.addEventListener("click", closeAddLeaveModal);
dom.cancelLeaveBtn.addEventListener("click", closeAddLeaveModal);
dom.leaveModal.addEventListener("click", (e) => {
    if (e.target === dom.leaveModal) closeAddLeaveModal();
});
dom.leavePersonSelect.addEventListener("change", () => {
    if (isExtendSickMode) exitExtendSickUI();
    checkSelectedLeaveWarning();
});
dom.leaveTypeSelect.addEventListener("change", () => {
    const leaveType = dom.leaveTypeSelect.value;
    if (isExtendSickMode && leaveType !== "Sick Leave") {
        exitExtendSickUI();
        checkSelectedLeaveWarning();
    }
    if (leaveType === "Weekend Leave" && (!dom.calcLeaveDays.value || dom.calcLeaveDays.readOnly)) {
        dom.calcLeaveDays.value = 2;
    }
    calculateLeaveDates();
});
dom.calcLeaveStart.addEventListener("change", calculateLeaveDates);
dom.calcLeaveDays.addEventListener("input", calculateLeaveDates);
dom.leaveForm.addEventListener("submit", handleLeaveFormSubmit);

// Person Modal Listeners
dom.closePersonModalBtn.addEventListener("click", closeModal);
dom.cancelPersonBtn.addEventListener("click", closeModal);
dom.personModal.addEventListener("click", (e) => {
    if (e.target === dom.personModal) closeModal();
});
dom.status.addEventListener("change", () => toggleFormFields(true));
dom.leaveStartDate.addEventListener("change", autoCalcEditLeaveDates);
dom.leaveDaysInput.addEventListener("input", autoCalcEditLeaveDates);
dom.personForm.addEventListener("submit", handlePersonFormSubmit);

// Escape Key closes active modal
document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!dom.quickEditModal.classList.contains("hidden")) closeQuickEditModal();
    if (!dom.settingsModal.classList.contains("hidden")) dom.settingsModal.classList.add("hidden");
    if (!dom.leaveModal.classList.contains("hidden")) closeAddLeaveModal();
    if (!dom.personModal.classList.contains("hidden")) closeModal();
});
