// Countdown to first pitch — Friday, June 5, 2026 at 7:05 PM.
const gameTime = new Date("2026-06-05T19:05:00").getTime();

const els = {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds"),
};

function pad(n) {
    return String(n).padStart(2, "0");
}

function updateCountdown() {
    const diff = gameTime - Date.now();

    if (diff <= 0) {
        els.days.textContent = "0";
        els.hours.textContent = "00";
        els.minutes.textContent = "00";
        els.seconds.textContent = "00";
        return;
    }

    const totalSeconds = Math.floor(diff / 1000);
    els.days.textContent = Math.floor(totalSeconds / 86400);
    els.hours.textContent = pad(Math.floor((totalSeconds % 86400) / 3600));
    els.minutes.textContent = pad(Math.floor((totalSeconds % 3600) / 60));
    els.seconds.textContent = pad(totalSeconds % 60);
}

updateCountdown();
setInterval(updateCountdown, 1000);
