/* ==========================================================================
   VTU Web Technology Laboratory - Assignment 1 (Q2: Student Portfolio)
   Student: VM Moulya | USN: 4GW24CS112 | CSE - 5th Semester
   File: js/certificates.js
   Description: Static GitHub Pages-friendly Certificate Management System.
     - Loads permanent certificates from data/certificates.js (no backend,
       no CORS issues, no reliance on localStorage for permanent storage).
     - Supports Add, View (JPG/PNG/PDF), Download, Edit, Delete, live Search,
       Category Filtering, and automatic gallery + table updates.
     - Provides one-click "Export certificates.js" so changes can be pushed
       permanently to GitHub Pages.
   ========================================================================== */

(function () {
    "use strict";

    var BASE_CATEGORIES = [
        "Online Course",
        "Technical Workshop",
        "Certification",
        "Internship",
        "Hackathon",
        "Seminar",
        "Other"
    ];

    var ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "pdf"];
    var MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

    // Working copy loaded from data/certificates.js (never depends on localStorage)
    var certificates = [];
    var activeCategory = "all";
    var searchQuery = "";
    var editingId = null;
    var hasUnsavedChanges = false;
    var pendingFiles = []; // Filenames uploaded during this session to copy into certificates/
    var formTempFile = null; // { file, objectUrl, cleanName, fileType }

    document.addEventListener("DOMContentLoaded", function () {
        if (!document.getElementById("cert-gallery")) return;

        loadInitialData();
        bindEvents();
        renderFilterButtons();
        renderAll();
    });

    /* ----------------------------------------------------------------------
       Helpers
       ---------------------------------------------------------------------- */
    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function cloneCertificates(list) {
        return (Array.isArray(list) ? list : []).map(function (item) {
            return {
                id: String(item.id || generateId()),
                name: String(item.name || "Untitled Certificate"),
                issuer: String(item.issuer || "Unknown Organisation"),
                date: String(item.date || ""),
                category: String(item.category || "Other"),
                skills: Array.isArray(item.skills)
                    ? item.skills.map(function (s) { return String(s).trim(); }).filter(Boolean)
                    : parseSkills(item.skills),
                filePath: String(item.filePath || ""),
                fileName: String(item.fileName || extractFileName(item.filePath || "certificate")),
                fileType: detectFileType(item.fileType || item.filePath || item.fileName || ""),
                previewUrl: item.previewUrl || "",
                isSessionNew: Boolean(item.isSessionNew)
            };
        });
    }

    function generateId() {
        return "cert-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    }

    function parseSkills(raw) {
        if (!raw) return [];
        return String(raw)
            .split(",")
            .map(function (s) { return s.trim(); })
            .filter(Boolean);
    }

    function extractFileName(path) {
        var parts = String(path || "").split(/[\\/]/);
        return parts[parts.length - 1] || "certificate";
    }

    function sanitizeFileName(name) {
        var raw = String(name || "certificate.pdf").trim().toLowerCase();
        var dotIndex = raw.lastIndexOf(".");
        var base = dotIndex !== -1 ? raw.slice(0, dotIndex) : raw;
        var ext = dotIndex !== -1 ? raw.slice(dotIndex + 1) : "";

        base = base
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "certificate";
        ext = ext.replace(/[^a-z0-9]/g, "");

        return ext ? base + "." + ext : base;
    }

    function getFileExtension(name) {
        var parts = String(name || "").toLowerCase().split(".");
        return parts.length > 1 ? parts[parts.length - 1] : "";
    }

    function detectFileType(hint) {
        var lower = String(hint || "").toLowerCase();
        if (lower === "pdf" || lower.endsWith(".pdf")) return "pdf";
        if (lower === "png" || lower.endsWith(".png")) return "png";
        return "jpg";
    }

    function getDisplayUrl(cert) {
        return cert.previewUrl || cert.filePath || "";
    }

    function formatDisplayDate(dateStr) {
        if (!dateStr) return "Date not set";
        var parts = String(dateStr).split("-");
        if (parts.length !== 3) return dateStr;
        var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        var monthIdx = parseInt(parts[1], 10) - 1;
        var day = parseInt(parts[2], 10);
        if (isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11 || isNaN(day)) return dateStr;
        return day + " " + months[monthIdx] + " " + parts[0];
    }

    function revokeIfBlob(url) {
        if (url && typeof URL !== "undefined" && URL.revokeObjectURL && url.indexOf("blob:") === 0) {
            URL.revokeObjectURL(url);
        }
    }

    function notify(message) {
        if (typeof window.showToast === "function") {
            window.showToast(message);
        }
    }

    /* ----------------------------------------------------------------------
       Data Loading & Reset
       ---------------------------------------------------------------------- */
    function loadInitialData() {
        // Revoke any previous blob URLs on reset
        certificates.forEach(function (cert) {
            revokeIfBlob(cert.previewUrl);
        });
        certificates = cloneCertificates(window.CERTIFICATES_DATA || []);
        hasUnsavedChanges = false;
        pendingFiles = [];
        activeCategory = "all";
    }

    /* ----------------------------------------------------------------------
       Filtering & Search
       ---------------------------------------------------------------------- */
    function getFilteredCertificates() {
        var q = searchQuery.trim().toLowerCase();
        return certificates.filter(function (cert) {
            var matchesCategory = activeCategory === "all" || cert.category === activeCategory;
            if (!matchesCategory) return false;
            if (!q) return true;

            var haystack = [
                cert.name,
                cert.issuer,
                cert.category,
                cert.date,
                formatDisplayDate(cert.date),
                cert.skills.join(" ")
            ].join(" ").toLowerCase();

            return haystack.indexOf(q) !== -1;
        });
    }

    function getAllCategories() {
        var seen = {};
        var list = [];

        certificates.forEach(function (c) {
            if (c.category && !seen[c.category]) {
                seen[c.category] = true;
                list.push(c.category);
            }
        });

        // Always keep common categories available when gallery is empty or small
        if (list.length === 0) {
            return BASE_CATEGORIES.slice(0, 4);
        }
        return list.sort();
    }

    /* ----------------------------------------------------------------------
       Rendering Functions
       ---------------------------------------------------------------------- */
    function renderAll() {
        renderUnsavedBanner();
        renderFilterButtons();
        renderGallery();
        renderTable();
    }

    function renderUnsavedBanner() {
        var banner = document.getElementById("unsaved-banner");
        var filesInfo = document.getElementById("pending-files-info");
        if (!banner) return;

        if (!hasUnsavedChanges) {
            banner.style.display = "none";
            return;
        }

        banner.style.display = "flex";
        if (filesInfo) {
            if (pendingFiles.length > 0) {
                filesInfo.innerHTML =
                    "Copy uploaded file(s) into <code>certificates/</code>: <strong>" +
                    pendingFiles.map(escapeHtml).join(", ") +
                    "</strong>. Then replace <code>data/certificates.js</code> with the exported file and push to GitHub.";
            } else {
                filesInfo.innerHTML =
                    "Export the updated <code>certificates.js</code> file, replace <code>data/certificates.js</code>, and push to GitHub Pages to keep your edits permanently.";
            }
        }
    }

    function renderFilterButtons() {
        var container = document.getElementById("cert-filter-buttons");
        if (!container) return;

        var categories = getAllCategories();
        if (activeCategory !== "all" && categories.indexOf(activeCategory) === -1) {
            activeCategory = "all";
        }

        var html =
            '<button type="button" class="filter-btn' +
            (activeCategory === "all" ? " active" : "") +
            '" data-cert-filter="all" aria-pressed="' + (activeCategory === "all") + '">All</button>';

        categories.forEach(function (cat) {
            var isActive = activeCategory === cat;
            html +=
                '<button type="button" class="filter-btn' +
                (isActive ? " active" : "") +
                '" data-cert-filter="' + escapeHtml(cat) +
                '" aria-pressed="' + isActive + '">' + escapeHtml(cat) + "</button>";
        });

        container.innerHTML = html;
    }

    function renderPreviewMarkup(cert) {
        var url = getDisplayUrl(cert);
        if (cert.fileType === "pdf") {
            return (
                '<div class="cert-pdf-preview" aria-label="PDF certificate preview">' +
                '<span class="pdf-badge">PDF</span>' +
                '<span class="pdf-filename">' + escapeHtml(cert.fileName) + "</span>" +
                "</div>"
            );
        }

        if (url) {
            return (
                '<img class="cert-thumb" src="' + escapeHtml(url) +
                '" alt="' + escapeHtml(cert.name) + ' certificate preview" loading="lazy">'
            );
        }

        return (
            '<img class="cert-thumb" src="images/certificate-placeholder.jpg" alt="Certificate preview placeholder" loading="lazy">'
        );
    }

    function renderGallery() {
        var gallery = document.getElementById("cert-gallery");
        var emptyState = document.getElementById("cert-empty-state");
        var countLabel = document.getElementById("cert-count");
        if (!gallery) return;

        var filtered = getFilteredCertificates();

        if (countLabel) {
            var total = certificates.length;
            if (total === 0) {
                countLabel.textContent = "0 certificates added yet";
            } else {
                var word = total === 1 ? "certificate" : "certificates";
                countLabel.textContent =
                    "Showing " + filtered.length + " of " + total + " " + word;
            }
        }

        if (certificates.length === 0) {
            gallery.innerHTML = "";
            if (emptyState) {
                emptyState.style.display = "block";
                emptyState.innerHTML =
                    "<h3>No Certificates Added Yet</h3>" +
                    "<p>No fake records are included. Click <strong>Add Certificate</strong> above to upload a JPG, PNG, or PDF certificate, " +
                    "or edit <code>data/certificates.js</code> directly for permanent GitHub Pages storage.</p>" +
                    '<button type="button" class="btn btn-primary btn-sm" id="empty-add-cert-btn">+ Add Your First Certificate</button>';
            }
            return;
        }

        if (filtered.length === 0) {
            gallery.innerHTML = "";
            if (emptyState) {
                emptyState.style.display = "block";
                emptyState.innerHTML =
                    "<h3>No Matching Certificates</h3>" +
                    "<p>Try clearing your search term or switching the category filter back to <strong>All</strong>.</p>" +
                    '<button type="button" class="btn btn-secondary btn-sm" id="clear-cert-filters-btn">Clear Search &amp; Filters</button>';
            }
            return;
        }

        if (emptyState) {
            emptyState.style.display = "none";
        }

        var cardsHtml = filtered.map(function (cert) {
            var fileUrl = getDisplayUrl(cert);
            var statusBadge = cert.isSessionNew
                ? '<span class="placeholder-tag" style="margin-left:0;">Unsaved Preview</span>'
                : '<span class="real-tag" style="margin-left:0;">Saved</span>';

            var skillsHtml = cert.skills.length
                ? '<div class="skill-chips">' +
                  cert.skills.map(function (skill) {
                      return '<span class="tag">' + escapeHtml(skill) + "</span>";
                  }).join("") +
                  "</div>"
                : "";

            return (
                '<article class="cert-card cert-card-active" data-id="' + escapeHtml(cert.id) + '">' +
                '<div class="cert-media">' +
                renderPreviewMarkup(cert) +
                "</div>" +
                '<div class="cert-body">' +
                '<div class="tag-row" style="margin-bottom:0.4rem;">' +
                '<span class="tag tag-primary">' + escapeHtml(cert.category) + "</span>" +
                '<span class="tag">' + escapeHtml(cert.fileType.toUpperCase()) + "</span>" +
                statusBadge +
                "</div>" +
                "<h3>" + escapeHtml(cert.name) + "</h3>" +
                '<p class="cert-meta"><strong>Organisation:</strong> ' + escapeHtml(cert.issuer) + "</p>" +
                '<p class="cert-meta"><strong>Completed:</strong> ' + escapeHtml(formatDisplayDate(cert.date)) + "</p>" +
                skillsHtml +
                '<div class="cert-actions">' +
                '<button type="button" class="btn btn-primary btn-sm cert-action-btn" data-action="view" data-id="' + escapeHtml(cert.id) + '">View</button>' +
                '<a class="btn btn-secondary btn-sm cert-action-btn" href="' + escapeHtml(fileUrl) + '" download="' + escapeHtml(cert.fileName) + '" data-action="download" data-id="' + escapeHtml(cert.id) + '">Download</a>' +
                '<button type="button" class="btn btn-secondary btn-sm cert-action-btn" data-action="edit" data-id="' + escapeHtml(cert.id) + '">Edit</button>' +
                '<button type="button" class="btn btn-danger btn-sm cert-action-btn" data-action="delete" data-id="' + escapeHtml(cert.id) + '">Delete</button>' +
                "</div>" +
                "</div>" +
                "</article>"
            );
        }).join("");

        gallery.innerHTML = cardsHtml;
    }

    function renderTable() {
        var tbody = document.getElementById("cert-table-body");
        if (!tbody) return;

        var filtered = getFilteredCertificates();
        if (filtered.length === 0) {
            var msg = certificates.length === 0
                ? "No certificates added yet. Use Add Certificate or update data/certificates.js."
                : "No certificates match the current search or category filter.";
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">' + msg + "</td></tr>";
            return;
        }

        tbody.innerHTML = filtered.map(function (cert, idx) {
            var statusTag = cert.isSessionNew
                ? '<span class="placeholder-tag" style="margin-left:0;">Unsaved</span>'
                : '<span class="real-tag" style="margin-left:0;">Saved</span>';
            return (
                "<tr>" +
                "<td>" + String(idx + 1).padStart(2, "0") + "</td>" +
                "<td><strong>" + escapeHtml(cert.name) + "</strong></td>" +
                "<td>" + escapeHtml(cert.issuer) + "</td>" +
                "<td>" + escapeHtml(cert.category) + "</td>" +
                "<td>" + escapeHtml(formatDisplayDate(cert.date)) + "</td>" +
                "<td>" + statusTag + "</td>" +
                "</tr>"
            );
        }).join("");
    }

    /* ----------------------------------------------------------------------
       Add / Edit Modal Logic
       ---------------------------------------------------------------------- */
    function openCertModal(certToEdit) {
        var modal = document.getElementById("cert-modal");
        var form = document.getElementById("cert-form");
        var title = document.getElementById("cert-modal-title");
        var submitBtn = document.getElementById("cert-submit-btn");
        var fileHint = document.getElementById("cert-file-hint");
        if (!modal || !form) return;

        clearFormErrors();
        form.reset();
        resetFormTempFile();

        if (certToEdit) {
            editingId = certToEdit.id;
            title.textContent = "Edit Certificate";
            submitBtn.textContent = "Save Changes";
            document.getElementById("cert-name").value = certToEdit.name;
            document.getElementById("cert-issuer").value = certToEdit.issuer;
            document.getElementById("cert-date").value = certToEdit.date;
            document.getElementById("cert-category").value = certToEdit.category;
            document.getElementById("cert-skills").value = certToEdit.skills.join(", ");
            if (fileHint) {
                fileHint.textContent = "Current file: " + certToEdit.fileName + " (leave empty to keep it)";
            }
            showUploadPreview(getDisplayUrl(certToEdit), certToEdit.fileType, certToEdit.fileName);
        } else {
            editingId = null;
            title.textContent = "Add Certificate";
            submitBtn.textContent = "Add to Gallery";
            if (fileHint) {
                fileHint.textContent = "Accepted formats: JPG, PNG, or PDF (max 10 MB)";
            }
            hideUploadPreview();
        }

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");
        document.getElementById("cert-name").focus();
    }

    function closeCertModal() {
        var modal = document.getElementById("cert-modal");
        if (!modal) return;
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
        resetFormTempFile();
        editingId = null;
    }

    function resetFormTempFile() {
        if (formTempFile && formTempFile.objectUrl) {
            revokeIfBlob(formTempFile.objectUrl);
        }
        formTempFile = null;
    }

    function showUploadPreview(url, fileType, fileName) {
        var box = document.getElementById("cert-upload-preview");
        if (!box || !url) return;
        box.style.display = "flex";

        if (fileType === "pdf") {
            box.innerHTML =
                '<span class="pdf-badge" style="font-size:0.85rem;padding:0.4rem 0.65rem;">PDF</span>' +
                '<div class="upload-preview-meta"><strong>' + escapeHtml(fileName) + "</strong>" +
                '<span>Ready to preview &amp; download</span></div>';
        } else {
            box.innerHTML =
                '<img src="' + escapeHtml(url) + '" alt="Selected certificate preview">' +
                '<div class="upload-preview-meta"><strong>' + escapeHtml(fileName) + "</strong>" +
                '<span>Image preview ready</span></div>';
        }
    }

    function hideUploadPreview() {
        var box = document.getElementById("cert-upload-preview");
        if (!box) return;
        box.style.display = "none";
        box.innerHTML = "";
    }

    function clearFormErrors() {
        var errIds = [
            "cert-file-error",
            "cert-name-error",
            "cert-issuer-error",
            "cert-date-error",
            "cert-category-error",
            "cert-skills-error"
        ];
        errIds.forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = "";
        });
        document.querySelectorAll("#cert-form .form-control").forEach(function (el) {
            el.classList.remove("invalid");
        });
    }

    function setFieldError(inputId, errorId, message) {
        var input = document.getElementById(inputId);
        var err = document.getElementById(errorId);
        if (message) {
            if (input) input.classList.add("invalid");
            if (err) err.textContent = message;
            return false;
        }
        if (input) input.classList.remove("invalid");
        if (err) err.textContent = "";
        return true;
    }

    function handleFileSelection(input) {
        clearFileError();
        resetFormTempFile();

        var file = input.files && input.files[0];
        if (!file) {
            hideUploadPreview();
            return;
        }

        var ext = getFileExtension(file.name);
        if (ALLOWED_EXTENSIONS.indexOf(ext) === -1) {
            setFieldError("cert-file", "cert-file-error", "Please upload only JPG, PNG, or PDF files.");
            input.value = "";
            hideUploadPreview();
            return;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setFieldError("cert-file", "cert-file-error", "File size must be 10 MB or smaller.");
            input.value = "";
            hideUploadPreview();
            return;
        }

        var cleanName = sanitizeFileName(file.name);
        var fileType = detectFileType(ext);
        var objectUrl = URL.createObjectURL(file);

        formTempFile = {
            file: file,
            objectUrl: objectUrl,
            cleanName: cleanName,
            fileType: fileType
        };

        showUploadPreview(objectUrl, fileType, cleanName);
    }

    function clearFileError() {
        setFieldError("cert-file", "cert-file-error", "");
    }

    function handleFormSubmit(event) {
        event.preventDefault();
        clearFormErrors();

        var nameVal = document.getElementById("cert-name").value.trim();
        var issuerVal = document.getElementById("cert-issuer").value.trim();
        var dateVal = document.getElementById("cert-date").value.trim();
        var categoryVal = document.getElementById("cert-category").value.trim();
        var skillsVal = document.getElementById("cert-skills").value.trim();
        var skillsArr = parseSkills(skillsVal);

        var ok = true;
        ok = setFieldError("cert-name", "cert-name-error", nameVal.length < 2 ? "Please enter the certificate name." : "") && ok;
        ok = setFieldError("cert-issuer", "cert-issuer-error", issuerVal.length < 2 ? "Please enter the issuing organisation." : "") && ok;
        ok = setFieldError("cert-date", "cert-date-error", !dateVal ? "Please choose the completion date." : "") && ok;
        ok = setFieldError("cert-category", "cert-category-error", !categoryVal ? "Please select a category." : "") && ok;
        ok = setFieldError("cert-skills", "cert-skills-error", skillsArr.length === 0 ? "Please enter at least one skill (comma-separated)." : "") && ok;

        var existingCert = editingId
            ? certificates.find(function (c) { return c.id === editingId; })
            : null;

        if (!existingCert && !formTempFile) {
            ok = setFieldError("cert-file", "cert-file-error", "Please upload a JPG, PNG, or PDF certificate file.") && ok;
        }

        if (!ok) return;

        if (existingCert) {
            existingCert.name = nameVal;
            existingCert.issuer = issuerVal;
            existingCert.date = dateVal;
            existingCert.category = categoryVal;
            existingCert.skills = skillsArr;
            existingCert.isSessionNew = true;

            if (formTempFile) {
                revokeIfBlob(existingCert.previewUrl);
                existingCert.previewUrl = formTempFile.objectUrl;
                existingCert.fileName = formTempFile.cleanName;
                existingCert.filePath = "certificates/" + formTempFile.cleanName;
                existingCert.fileType = formTempFile.fileType;
                if (pendingFiles.indexOf(formTempFile.cleanName) === -1) {
                    pendingFiles.push(formTempFile.cleanName);
                }
                formTempFile = null; // Ownership transferred to certificate card
            }

            hasUnsavedChanges = true;
            closeCertModal();
            renderAll();
            notify("Certificate updated! Export certificates.js to save permanently.");
        } else {
            var newCert = {
                id: generateId(),
                name: nameVal,
                issuer: issuerVal,
                date: dateVal,
                category: categoryVal,
                skills: skillsArr,
                filePath: "certificates/" + formTempFile.cleanName,
                fileName: formTempFile.cleanName,
                fileType: formTempFile.fileType,
                previewUrl: formTempFile.objectUrl,
                isSessionNew: true
            };

            if (pendingFiles.indexOf(formTempFile.cleanName) === -1) {
                pendingFiles.push(formTempFile.cleanName);
            }
            formTempFile = null; // Ownership transferred to certificate card

            certificates.unshift(newCert);
            hasUnsavedChanges = true;
            activeCategory = "all";
            closeCertModal();
            renderAll();
            notify("Certificate added! Remember to export certificates.js for GitHub Pages.");
        }
    }

    /* ----------------------------------------------------------------------
       Viewer Modal (JPG, PNG & PDF)
       ---------------------------------------------------------------------- */
    function openViewerModal(cert) {
        var modal = document.getElementById("cert-view-modal");
        var body = document.getElementById("cert-view-body");
        var title = document.getElementById("cert-view-title");
        var meta = document.getElementById("cert-view-meta");
        var downloadBtn = document.getElementById("cert-view-download");
        var newTabBtn = document.getElementById("cert-view-newtab");
        if (!modal || !body) return;

        var url = getDisplayUrl(cert);
        title.textContent = cert.name;
        meta.textContent =
            cert.issuer + " · " + formatDisplayDate(cert.date) + " · " + cert.category +
            (cert.skills.length ? " · Skills: " + cert.skills.join(", ") : "");

        if (cert.fileType === "pdf") {
            body.innerHTML =
                '<iframe class="cert-viewer-pdf" src="' + escapeHtml(url) + '" title="' + escapeHtml(cert.name) + '"></iframe>' +
                '<p class="muted-note" style="margin-top:0.65rem;text-align:center;">If the PDF preview does not display inside your browser, use <strong>Open in New Tab</strong> or <strong>Download</strong>.</p>';
        } else {
            body.innerHTML =
                '<img class="cert-viewer-img" src="' + escapeHtml(url) + '" alt="' + escapeHtml(cert.name) + '">';
        }

        downloadBtn.setAttribute("href", url);
        downloadBtn.setAttribute("download", cert.fileName);
        newTabBtn.setAttribute("href", url);

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");
    }

    function closeViewerModal() {
        var modal = document.getElementById("cert-view-modal");
        var body = document.getElementById("cert-view-body");
        if (!modal) return;
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
        if (body) body.innerHTML = "";
    }

    /* ----------------------------------------------------------------------
       Export data/certificates.js for Permanent GitHub Pages Storage
       ---------------------------------------------------------------------- */
    function buildCertificatesJsContent() {
        var cleanExport = certificates.map(function (c) {
            return {
                id: c.id,
                name: c.name,
                issuer: c.issuer,
                date: c.date,
                category: c.category,
                skills: c.skills,
                filePath: c.filePath,
                fileName: c.fileName,
                fileType: c.fileType
            };
        });

        return (
            "/* ==========================================================================\n" +
            "   Certificate Data File (Permanent Storage for GitHub Pages)\n" +
            "   File: data/certificates.js\n" +
            "   Updated automatically via Export on certificates.html.\n" +
            "   Ensure every referenced file exists inside the certificates/ folder.\n" +
            "   ========================================================================== */\n\n" +
            "window.CERTIFICATES_DATA = " +
            JSON.stringify(cleanExport, null, 4) +
            ";\n"
        );
    }

    function exportCertificatesFile() {
        var content = buildCertificatesJsContent();
        var blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "certificates.js";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function () { revokeIfBlob(url); }, 1000);
        notify("Downloaded certificates.js! Replace data/certificates.js and push to GitHub.");
    }

    function copyDataSnippet() {
        var content = buildCertificatesJsContent();
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(content).then(function () {
                notify("Copied full certificates.js code to clipboard!");
            }).catch(function () {
                notify("Use Export certificates.js to download the file.");
            });
        } else {
            notify("Use Export certificates.js to download the file.");
        }
    }

    /* ----------------------------------------------------------------------
       Event Wiring
       ---------------------------------------------------------------------- */
    function bindEvents() {
        var addBtn = document.getElementById("add-cert-btn");
        if (addBtn) addBtn.addEventListener("click", function () { openCertModal(null); });

        var exportBtn = document.getElementById("export-cert-btn");
        if (exportBtn) exportBtn.addEventListener("click", exportCertificatesFile);

        var bannerExportBtn = document.getElementById("banner-export-btn");
        if (bannerExportBtn) bannerExportBtn.addEventListener("click", exportCertificatesFile);

        var copyBtn = document.getElementById("copy-cert-data-btn");
        if (copyBtn) copyBtn.addEventListener("click", copyDataSnippet);

        var resetBtn = document.getElementById("reset-cert-changes-btn");
        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                if (confirm("Discard unsaved session changes and reload data/certificates.js?")) {
                    loadInitialData();
                    searchQuery = "";
                    var searchInput = document.getElementById("cert-search");
                    if (searchInput) searchInput.value = "";
                    renderAll();
                    notify("Reloaded saved certificates from data/certificates.js.");
                }
            });
        }

        // Search input
        var searchInput = document.getElementById("cert-search");
        if (searchInput) {
            searchInput.addEventListener("input", function () {
                searchQuery = searchInput.value;
                renderGallery();
                renderTable();
            });
        }

        // Category filter buttons (delegated)
        var filterContainer = document.getElementById("cert-filter-buttons");
        if (filterContainer) {
            filterContainer.addEventListener("click", function (event) {
                var btn = event.target.closest("[data-cert-filter]");
                if (!btn) return;
                activeCategory = btn.getAttribute("data-cert-filter");
                renderFilterButtons();
                renderGallery();
                renderTable();
            });
        }

        // Empty state buttons (delegated)
        var emptyState = document.getElementById("cert-empty-state");
        if (emptyState) {
            emptyState.addEventListener("click", function (event) {
                if (event.target.id === "empty-add-cert-btn") {
                    openCertModal(null);
                } else if (event.target.id === "clear-cert-filters-btn") {
                    searchQuery = "";
                    activeCategory = "all";
                    if (searchInput) searchInput.value = "";
                    renderAll();
                }
            });
        }

        // Card View / Edit / Delete actions (delegated)
        var gallery = document.getElementById("cert-gallery");
        if (gallery) {
            gallery.addEventListener("click", function (event) {
                var actionEl = event.target.closest("[data-action]");
                if (!actionEl) return;
                var action = actionEl.getAttribute("data-action");
                var id = actionEl.getAttribute("data-id");
                var cert = certificates.find(function (c) { return c.id === id; });
                if (!cert) return;

                if (action === "view") {
                    openViewerModal(cert);
                } else if (action === "edit") {
                    openCertModal(cert);
                } else if (action === "delete") {
                    if (confirm('Delete "' + cert.name + '" from the certificate gallery?')) {
                        revokeIfBlob(cert.previewUrl);
                        certificates = certificates.filter(function (c) { return c.id !== id; });
                        hasUnsavedChanges = true;
                        renderAll();
                        notify("Certificate deleted. Export certificates.js to update GitHub.");
                    }
                }
            });
        }

        // Modal form controls
        var form = document.getElementById("cert-form");
        if (form) form.addEventListener("submit", handleFormSubmit);

        var fileInput = document.getElementById("cert-file");
        if (fileInput) fileInput.addEventListener("change", function () { handleFileSelection(fileInput); });

        // Close buttons & backdrop clicks
        document.querySelectorAll("[data-close-modal='cert-modal']").forEach(function (el) {
            el.addEventListener("click", closeCertModal);
        });
        document.querySelectorAll("[data-close-modal='cert-view-modal']").forEach(function (el) {
            el.addEventListener("click", closeViewerModal);
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                closeCertModal();
                closeViewerModal();
            }
        });
    }
})();
