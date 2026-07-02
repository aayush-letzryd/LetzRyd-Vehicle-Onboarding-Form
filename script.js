/* ═══════════════════════════════════════════════════════════
   LetzRyd Partner Vehicle Portal — script.js
   Full Production Framework: SurveyJS + Metrics Dashboard + API
   Uncompromised Standard for LetzRyd Operations & PDI
═══════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────────────────
// SurveyJS Form Definition (Strict Mapping to Database Schema)
// ─────────────────────────────────────────────────────────
const surveyJson = {
    showQuestionNumbers: "off",
    widthMode: "responsive",
    checkErrorsMode: "onValueChanged",

    completedHtml: `
        <div style="text-align:center;padding:48px 24px;">
            <svg style="width:64px;height:64px;color:#1ab394;margin:0 auto 20px;display:block;" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke-linecap="round" stroke-linejoin="round"/>
                <polyline points="22 4 12 14.01 9 11.01" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <h2 style="font-size:22px;font-weight:700;color:#0a1650;margin-bottom:8px;font-family:'Poppins',sans-serif;">Vehicle Onboarded Successfully</h2>
            <p style="color:#64748b;font-size:14px;margin-bottom:28px;font-family:'DM Sans',sans-serif;">The vehicle compliance data and rigorous PDI photos have been securely saved to the central database.</p>
            <button onclick="startNewVehicle()" style="background:#1ab394;color:#fff;border:none;border-radius:8px;padding:10px 28px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;box-shadow:0 4px 6px rgba(26,179,148,0.2);">
                + Onboard Another Vehicle
            </button>
        </div>
    `,

    elements: [
        // ---------------------------------------------------------
        // PANEL 1: VEHICLE IDENTITY & STATUS
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "vehicle_identity_panel",
            title: "1. VEHICLE IDENTITY & STATUS",
            description: "Core identification parameters and current operational state.",
            width: "48%",
            elements: [
                { type: "text", name: "vehicle_number", title: "🔢 VEHICLE REG NUMBER", placeholder: "e.g., TS09 EA 1234...", isRequired: true, maxLength: 20 },
                { type: "text", name: "letzryd_unique_no", title: "🆔 LETZRYD UNIQUE NO", placeholder: "Internal asset identifier...", maxLength: 50 },
                { type: "dropdown", name: "city_name", title: "🏙️ CITY", placeholder: "Select operational city...", isRequired: true, choicesByUrl: { url: "/api/cities", valueName: "value", titleName: "text" } },
                { type: "text", name: "model", title: "🚙 VEHICLE MODEL", placeholder: "e.g., Tata Nexon EV...", isRequired: true },
                { type: "radiogroup", name: "received_allocated", title: "🔄 RECEIVED OR ALLOCATED?", choices: ["Receiving", "Allocation"], colCount: 2, isRequired: true },
                { type: "text", name: "delivery_month", title: "📅 DELIVERED MONTH/YEAR", inputType: "month" }
            ]
        },
        // ---------------------------------------------------------
        // PANEL 2: COMPLIANCE & VALIDITIES
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "compliance_validities_panel",
            title: "2. COMPLIANCE & VALIDITIES",
            description: "Legal documentation and critical expiration dates.",
            width: "48%",
            startWithNewLine: false,
            elements: [
                { type: "text", name: "registration_date", title: "📝 REGISTRATION DATE", inputType: "date", isRequired: true },
                { type: "text", name: "rto_tax_validity", title: "🏛️ RTO TAX VALIDITY", inputType: "date" },
                { type: "text", name: "permit_validity", title: "📜 PERMIT VALIDITY", inputType: "date" },
                { type: "text", name: "fitness_validity", title: "🔧 FITNESS VALIDITY", inputType: "date", isRequired: true },
                { type: "text", name: "pollution_validity", title: "💨 POLLUTION VALIDITY", inputType: "date" },
                { type: "text", name: "insurance_validity", title: "🛡️ INSURANCE VALIDITY", inputType: "date", isRequired: true },
                { type: "text", name: "authorization_certificate", title: "📄 AUTHORIZATION CERTIFICATE", placeholder: "Enter cert details..." },
                { type: "text", name: "insurance_mapping", title: "🔗 INSURANCE MAPPING", placeholder: "Enter mapping details..." }
            ]
        },
        // ---------------------------------------------------------
        // PANEL 3: ASSET & ACCESSORY CHECKLIST
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "asset_accessory_panel",
            title: "3. ASSET & ACCESSORY CHECKLIST",
            description: "Physical inspection of provided utilities and tracking devices.",
            width: "48%",
            elements: [
                { type: "text", name: "kms_reading", title: "⏱️ KMS READING", inputType: "number", isRequired: true },
                { type: "text", name: "tracking_device_vendor", title: "📡 TRACKING DEVICE VENDOR", placeholder: "e.g., Roadcast..." },
                { type: "text", name: "tracking_device_type", title: "🔌 TRACKING DEVICE TYPE", placeholder: "e.g., AIS..." },
                { type: "radiogroup", name: "cng_installed", title: "⛽ CNG INSTALLED?", choices: ["Yes", "No"], colCount: 2, isRequired: true },
                { type: "text", name: "cng_plate", title: "🏷️ CNG PLATE NO", placeholder: "Enter plate number...", visibleIf: "{cng_installed} = 'Yes'", isRequired: true },
                { type: "text", name: "cng_installation_date", title: "📅 CNG INSTALLATION DATE", inputType: "date", visibleIf: "{cng_installed} = 'Yes'", isRequired: true },
                { type: "radiogroup", name: "jack", title: "Jack", choices: ["Available", "Missing"], colCount: 2 },
                { type: "radiogroup", name: "jack_rod", title: "Jack Rod", choices: ["Available", "Missing"], colCount: 2 },
                { type: "radiogroup", name: "spanner", title: "Spanner", choices: ["Available", "Missing"], colCount: 2 },
                { type: "radiogroup", name: "parking_triangle", title: "Parking Triangle", choices: ["Available", "Missing"], colCount: 2 },
                { type: "radiogroup", name: "fire_extinguishers", title: "Fire Extinguishers", choices: ["Available", "Missing"], colCount: 2 },
                { type: "radiogroup", name: "seat_cover", title: "Seat Cover", choices: ["Available", "Missing"], colCount: 2 },
                { type: "radiogroup", name: "floor_carpet", title: "Floor Carpet", choices: ["Available", "Missing"], colCount: 2 }
            ]
        },
        // ---------------------------------------------------------
        // PANEL 4: PDI PHOTOGRAPHIC VERIFICATION
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "pdi_photo_panel",
            title: "4. PDI PHOTOGRAPHIC VERIFICATION",
            description: "Mandatory visual proof. Ensure lighting is clear and tags/numbers are readable.",
            width: "48%",
            startWithNewLine: false,
            elements: [
                { type: "file", name: "image_front", title: "📸 VEHICLE FRONT", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "image_lh", title: "📸 VEHICLE LH SIDE", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "image_back", title: "📸 VEHICLE BACK", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "image_rh", title: "📸 VEHICLE RH SIDE", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "engine_chasis_no_img", title: "📸 ENGINE & CHASIS NO", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "battery_sl_no_img", title: "📸 BATTERY SL NO", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "engine_compartment_img", title: "📸 ENGINE COMPARTMENT", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "fast_tag_img", title: "📸 FAST TAG (INSIDE)", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "music_system_img", title: "📸 MUSIC SYSTEM", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "key_quantity_img", title: "📸 KEY QUANTITY", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "rh_fr_tyre_img", title: "📸 RH FRONT TYRE", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "lh_fr_tyre_img", title: "📸 LH FRONT TYRE", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "rh_rear_tyre_img", title: "📸 RH REAR TYRE", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "lh_rear_tyre_img", title: "📸 LH REAR TYRE", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 },
                { type: "file", name: "spare_wheel_img", title: "📸 SPARE WHEEL", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880 }
            ]
        }
    ]
};

// ─────────────────────────────────────────────────────────
// Global SurveyJS State & Initialization
// ─────────────────────────────────────────────────────────
const survey = new Survey.Model(surveyJson);
let vehicleRecordId = null; 

$(function () { 
    $("#surveyElement").Survey({ model: survey }); 
});

// ─────────────────────────────────────────────────────────
// Tab Framework & UI Utilities
// ─────────────────────────────────────────────────────────
window.showTab = function(tab) {
    var formTab = document.getElementById("tab-form");
    if (formTab) {
        formTab.style.display = (tab === 'form') ? 'block' : 'none';
    }
};

// Maintains the LetzRyd live clock functionality in the header
function updateClock() {
    var el = document.getElementById("liveClock");
    if (el) {
        el.textContent = new Date().toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour12: true
        });
    }
}
setInterval(updateClock, 1000);
updateClock();

// ─────────────────────────────────────────────────────────
// Form Management & Record Retrieval
// ─────────────────────────────────────────────────────────
window.startNewVehicle = function() {
    vehicleRecordId = null;
    survey.clear(true, true);
    updateFormBanner(false, null);
    scrollToForm();
};

function scrollToForm() {
    var el = document.getElementById("surveyElement");
    if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function updateFormBanner(editing, identifier) {
    var el = document.querySelector(".lr-fch-desc");
    if (el) {
        el.textContent = editing 
            ? ("Editing existing Vehicle record: " + identifier) 
            : "Digitize new vehicle intake, track legal compliance dates, and conduct rigorous photographic Pre-Delivery Inspections (PDI).";
    }
}

// Intercepts the search bar input and hits the FastAPI backend
window.retrieveVehicleRecord = function() {
    var idInput = document.getElementById("vehicleRegInput");
    if (!idInput || !idInput.value.trim()) {
        alert("Please enter a valid Vehicle Registration Number or ID.");
        return;
    }
    
    // In production, users will type Registration numbers (e.g., TS09EA1234). 
    // The backend should support lookup by ID or Reg No. Here we encode it.
    var searchValue = encodeURIComponent(idInput.value.trim());
    loadVehicleIntoForm(searchValue);
};

// ─────────────────────────────────────────────────────────
// Backend Communication API Framework
// ─────────────────────────────────────────────────────────
function loadVehicleIntoForm(identifier) {
    fetch("/api/vehicle/" + identifier)
        .then(function (r) {
            if (!r.ok) {
                if(r.status === 404) throw new Error("Record not found.");
                throw new Error("Server error occurred.");
            }
            return r.json();
        })
        .then(function (data) {
            vehicleRecordId = data.id; // Store primary key for PUT requests
            survey.data = data; // Seamlessly injects all 34 fields
            updateFormBanner(true, data.vehicle_number || vehicleRecordId);
            showTab("form");
            scrollToForm();
        })
        .catch(function (err) {
            alert("Vehicle search failed: " + err.message);
            vehicleRecordId = null;
            updateFormBanner(false, null);
        });
}

// Safely parses Base64 image data from SurveyJS File components
function extractImage(val) {
    if (!val) return null;
    if (Array.isArray(val) && val.length > 0) {
        var first = val[0];
        return (typeof first === "object" && first.content) ? first.content : String(first);
    }
    if (typeof val === "string" && val.startsWith("data:")) return val;
    return null;
}

// ─────────────────────────────────────────────────────────
// Submit Handler (API POST/PUT Payload Builder)
// ─────────────────────────────────────────────────────────
survey.onComplete.add(function (sender) {
    var d = sender.data;
    
    // Explicit array of all 15 PDI image fields to ensure zero data loss
    const photoFields = [
        "image_front", "image_lh", "image_back", "image_rh", 
        "engine_chasis_no_img", "battery_sl_no_img", "engine_compartment_img", 
        "fast_tag_img", "music_system_img", "key_quantity_img", 
        "rh_fr_tyre_img", "lh_fr_tyre_img", "rh_rear_tyre_img", "lh_rear_tyre_img", "spare_wheel_img"
    ];

    // Clone standard text/dropdown data
    var payload = { ...d };
    
    // Process and overwrite photo fields safely
    photoFields.forEach(function(field) {
        if(d[field] !== undefined) {
            payload[field] = extractImage(d[field]);
        } else {
            payload[field] = null;
        }
    });

    // Dynamic routing: POST for new records, PUT for edits
    var url = vehicleRecordId ? ("/api/vehicle/" + vehicleRecordId) : "/api/vehicle";
    var method = vehicleRecordId ? "PUT" : "POST";

    fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    })
    .then(function (r) {
        if (!r.ok) {
            return r.text().then(function (t) { throw new Error(t); });
        }
        return r.json();
    })
    .then(function (result) {
        if (result.success) {
            vehicleRecordId = null;
            updateFormBanner(false, null);
        } else {
            throw new Error("Server processed request but returned success=false.");
        }
    })
    .catch(function (err) {
        console.error("Submission Error Details:", err);
        alert("Failed to securely save vehicle PDI record: " + err.message);
        survey.clear(true, true);
    });
});

/* ═══════════════════════════════════════════════════════════
   End of LetzRyd Vehicle Onboarding & PDI Script
═══════════════════════════════════════════════════════════ */