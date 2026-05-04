const API_URL = 'http://localhost:8080/api';
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let isLoginMode = true;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    updateNav();
    showSection('homeSection');
});

// Navigation
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');

    if (sectionId === 'jobsSection') {
        fetchJobs();
    } else if (sectionId === 'applicationsSection' && currentUser) {
        fetchUserApplications();
    }
}

function updateNav() {
    const navLinks = document.getElementById('navLinks');
    
    if (currentUser) {
        let linksHtml = `
            <a href="#" onclick="showSection('homeSection')">Home</a>
            <a href="#" onclick="showSection('jobsSection')">Find Jobs</a>
        `;
        
        if (currentUser.role === 'USER') {
            linksHtml += `<a href="#" onclick="showSection('applicationsSection')">My Applications</a>`;
            document.getElementById('addJobBtn').style.display = 'none';
        } else if (currentUser.role === 'ADMIN') {
            linksHtml += `<a href="#" onclick="showSection('adminDashboardSection')">Manage Applications</a>`;
            document.getElementById('addJobBtn').style.display = 'block';
        }
        
        linksHtml += `<a href="#" onclick="logout()" class="btn-secondary">Logout (${currentUser.username})</a>`;
        navLinks.innerHTML = linksHtml;
    } else {
        navLinks.innerHTML = `
            <a href="#" onclick="showSection('homeSection')">Home</a>
            <a href="#" onclick="showSection('jobsSection')">Find Jobs</a>
            <a href="#" onclick="showSection('loginSection')" class="btn-primary" id="navLoginBtn">Sign In</a>
        `;
        document.getElementById('addJobBtn').style.display = 'none';
    }
}

// Authentication
function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    document.getElementById('authTitle').innerText = isLoginMode ? 'Welcome Back' : 'Create Account';
    document.getElementById('authSubtitle').innerText = isLoginMode ? 'Sign in to continue to Elevate.' : 'Join Elevate to find your dream job.';
    document.getElementById('authSubmitBtn').innerText = isLoginMode ? 'Sign In' : 'Sign Up';
    document.getElementById('authSwitchText').innerText = isLoginMode ? "Don't have an account?" : "Already have an account?";
    document.getElementById('authSwitchText').nextElementSibling.innerText = isLoginMode ? 'Sign up' : 'Sign in';
    document.getElementById('roleGroup').style.display = isLoginMode ? 'none' : 'block';
    document.getElementById('authMessage').innerText = '';
}

async function handleAuth(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;
    const msgEl = document.getElementById('authMessage');

    const endpoint = isLoginMode ? '/auth/login' : '/auth/register';
    const payload = isLoginMode ? { username, password } : { username, password, role };

    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            if (isLoginMode) {
                const user = await response.json();
                localStorage.setItem('currentUser', JSON.stringify(user));
                currentUser = user;
                updateNav();
                showSection('homeSection');
            } else {
                msgEl.innerText = 'Registration successful! Please sign in.';
                msgEl.className = 'message success';
                toggleAuthMode();
            }
        } else {
            const err = await response.text();
            msgEl.innerText = err || 'Authentication failed';
            msgEl.className = 'message error';
        }
    } catch (error) {
        msgEl.innerText = 'Network error. Make sure backend is running.';
        msgEl.className = 'message error';
    }
}

function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    updateNav();
    showSection('homeSection');
}

// Jobs
async function fetchJobs(query = '') {
    const listEl = document.getElementById('jobsList');
    listEl.innerHTML = '<div class="loader"></div>';
    
    let url = `${API_URL}/jobs`;
    if (query) url += `/search?query=${encodeURIComponent(query)}`;

    try {
        const response = await fetch(url);
        const jobs = await response.json();
        
        if (jobs.length === 0) {
            listEl.innerHTML = '<p>No jobs found.</p>';
            return;
        }

        listEl.innerHTML = jobs.map(job => `
            <div class="job-card glass-panel">
                <div class="job-card-header">
                    <span class="job-company">${job.company}</span>
                </div>
                <h3 class="job-title">${job.title}</h3>
                <div class="job-location"><i class="fa-solid fa-location-dot"></i> ${job.location}</div>
                <p class="job-desc">${job.description}</p>
                <div class="job-footer">
                    <span class="job-salary">${job.salary || 'Not specified'}</span>
                    ${currentUser && currentUser.role === 'USER' ? 
                        `<button class="btn-primary" onclick="applyForJob(${job.id})">Apply</button>` : 
                     currentUser && currentUser.role === 'ADMIN' ?
                        `<button class="btn-secondary" onclick="deleteJob(${job.id})"><i class="fa-solid fa-trash"></i></button>` :
                        `<button class="btn-primary" onclick="showSection('loginSection')">Login to Apply</button>`
                    }
                </div>
            </div>
        `).join('');
    } catch (error) {
        listEl.innerHTML = '<p class="error">Failed to load jobs.</p>';
    }
}

function searchJobsFromHero() {
    const query = document.getElementById('heroSearchInput').value;
    document.getElementById('jobsSearchInput').value = query;
    showSection('jobsSection');
    fetchJobs(query);
}

// Add Job
function showAddJobModal() { document.getElementById('jobModal').style.display = 'block'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }

async function handleAddJob(e) {
    e.preventDefault();
    const payload = {
        title: document.getElementById('jobTitle').value,
        company: document.getElementById('jobCompany').value,
        location: document.getElementById('jobLocation').value,
        salary: document.getElementById('jobSalary').value,
        description: document.getElementById('jobDescription').value
    };

    try {
        const response = await fetch(`${API_URL}/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            closeModal('jobModal');
            document.getElementById('addJobForm').reset();
            fetchJobs();
        } else {
            alert('Failed to post job');
        }
    } catch (error) {
        alert('Network error');
    }
}

async function deleteJob(id) {
    if(!confirm('Delete this job?')) return;
    await fetch(`${API_URL}/jobs/${id}`, { method: 'DELETE' });
    fetchJobs();
}

// Applications
async function applyForJob(jobId) {
    try {
        const response = await fetch(`${API_URL}/applications/apply`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id, jobId: jobId })
        });

        if (response.ok) {
            alert('Application submitted successfully!');
        } else {
            const err = await response.text();
            alert(err);
        }
    } catch (error) {
        alert('Network error');
    }
}

async function fetchUserApplications() {
    const listEl = document.getElementById('applicationsList');
    listEl.innerHTML = '<div class="loader"></div>';

    try {
        const response = await fetch(`${API_URL}/applications/user/${currentUser.id}`);
        const apps = await response.json();

        if (apps.length === 0) {
            listEl.innerHTML = '<p>You haven\'t applied to any jobs yet.</p>';
            return;
        }

        listEl.innerHTML = apps.map(app => `
            <div class="job-card glass-panel">
                <h3 class="job-title">${app.job.title}</h3>
                <div class="job-company">${app.job.company}</div>
                <div style="margin-top: 1rem; display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 0.8rem; color: var(--text-secondary)">Applied: ${new Date(app.appliedAt).toLocaleDateString()}</span>
                    <span class="status-badge status-${app.status}">${app.status}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        listEl.innerHTML = '<p class="error">Failed to load applications.</p>';
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.className === 'modal') {
        event.target.style.display = "none";
    }
}
