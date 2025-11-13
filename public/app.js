// -------- Router (simple SPA) --------
const sections = document.querySelectorAll("section[data-route]");
function go(route){
sections.forEach(s => s.style.display = (s.dataset.route === route ? "block" : "none"));
window.scrollTo({ top: 0, behavior: "smooth" });
history.replaceState(null, "", `#${route}`);
}
document.querySelectorAll("[data-go]").forEach(a => {
a.addEventListener("click", e => { e.preventDefault(); go(a.dataset.go); });
});
go(location.hash?.slice(1) || "home");

// -------- Auth Modal --------
const modal = document.getElementById("auth-modal");
document.querySelectorAll("[data-open-auth]").forEach(el => el.onclick = () => { if(modal) modal.style.display = "flex"; });
document.querySelectorAll("[data-close-auth]").forEach(el => el.onclick = () => { if(modal) modal.style.display = "none"; });
if (modal) modal.addEventListener("click", (e)=>{ if(e.target===modal) modal.style.display="none"; });

// Tabs
const loginTab = document.getElementById("tab-login");
const signupTab = document.getElementById("tab-signup");
const loginFormWrap = document.getElementById("login-form");
const signupFormWrap = document.getElementById("signup-form");
function activate(tab){
if(!loginTab || !signupTab || !loginFormWrap || !signupFormWrap) return;
[loginTab, signupTab].forEach(t=>t.classList.remove("active"));
[loginFormWrap, signupFormWrap].forEach(f=>f.classList.add("hidden"));
if(tab==="login"){ loginTab.classList.add("active"); loginFormWrap.classList.remove("hidden"); }
else { signupTab.classList.add("active"); signupFormWrap.classList.remove("hidden"); }
}
if (loginTab && signupTab){ loginTab.onclick = ()=>activate("login"); signupTab.onclick = ()=>activate("signup"); activate("login"); }

// Login/Signup demo handlers
const toast = document.getElementById("toast");
function showToast(msg){ if(!toast) return; toast.textContent = msg; toast.style.display="block"; setTimeout(()=>toast.style.display="none", 2200); }

const formLogin = document.getElementById("form-login");
if (formLogin) formLogin.addEventListener("submit", e => { e.preventDefault(); showToast("🔐 Logged in (demo)."); if(modal) modal.style.display="none"; });

const formSignup = document.getElementById("form-signup");
if (formSignup) formSignup.addEventListener("submit", e => { e.preventDefault(); showToast("🎉 Account created (demo)."); if(modal) modal.style.display="none"; });

// -------- Booking form + live price --------
const servicePrices = { haircut:12, styling:20, color:35, shave:10, manicure:15, pedicure:18 };
const bookingForm = document.getElementById("booking-form");
const priceOut = document.getElementById("price");

function calcPrice(){
if(!bookingForm || !priceOut) return;
let total = 0;
bookingForm.querySelectorAll("input[name='services']:checked").forEach(cb => total += servicePrices[cb.value] || 0);
priceOut.textContent = total ? `$${total.toFixed(2)}` : "$0.00";
}
if (bookingForm){
bookingForm.querySelectorAll("input[name='services']").forEach(cb => cb.onchange = calcPrice);
bookingForm.addEventListener("submit", e=>{
e.preventDefault();
showToast("✅ Booking submitted! (Demo only)");
bookingForm.reset(); calcPrice();
});
calcPrice();
}

// -------- Admin demo rows --------
const apptTable = document.getElementById("appt-body");
if (apptTable){
const demoRows = [
{name:"Aisha Khan", service:"Haircut + Color", time:"Today 4:30 PM", stylist:"Nadia"},
{name:"Rahim U.", service:"Beard Trim", time:"Today 6:00 PM", stylist:"Omar"},
{name:"Sarah L.", service:"Manicure", time:"Tomorrow 11:15 AM", stylist:"Anika"},
];
apptTable.innerHTML = demoRows.map(r=>`<tr><td>${r.name}</td><td>${r.service}</td><td>${r.time}</td><td>${r.stylist}</td></tr>`).join("");
}

