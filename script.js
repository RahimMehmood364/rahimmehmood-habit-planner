const storageKey = "rahim-habit-planner-v1";
const form = document.querySelector("#habit-form");
const nameInput = document.querySelector("#habit-name");
const habitList = document.querySelector("#habit-list");
const message = document.querySelector("#message");
const weeklySummary = document.querySelector("#weekly-summary");
const weeklyBar = document.querySelector("#weekly-bar");
const weekDays = document.querySelector("#week-days");
let habits = [];
let displayedDay = "";

function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function moveDay(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(saved)) {
      habits = saved.filter(habit =>
        habit && typeof habit.name === "string" && Array.isArray(habit.completedDates)
      ).map(habit => ({
        name: habit.name,
        completedDates: [...new Set(habit.completedDates.filter(day =>
          typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
        ))]
      }));
    }
  } catch {
    message.textContent = "Saved habits could not be loaded.";
  }
}

function saveHabits() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(habits));
    message.textContent = "Changes saved in this browser.";
  } catch {
    message.textContent = "Browser storage is unavailable. Changes may be lost when you close the page.";
  }
}

function getStreak(habit, today) {
  const completed = new Set(habit.completedDates);
  let day = new Date(today);
  if (!completed.has(dateKey(day))) day = moveDay(day, -1);
  let count = 0;
  while (completed.has(dateKey(day))) {
    count++;
    day = moveDay(day, -1);
  }
  return count;
}

function showWeekly(today) {
  const monday = moveDay(today, -((today.getDay() + 6) % 7));
  weekDays.replaceChildren();
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const day = moveDay(monday, i);
    const key = dateKey(day);
    const count = habits.filter(habit => habit.completedDates.includes(key)).length;
    total += count;
    const item = document.createElement("li");
    const label = document.createElement("strong");
    const value = document.createElement("span");
    label.textContent = day.toLocaleDateString(undefined, { weekday: "short" });
    value.textContent = count + " / " + habits.length;
    item.append(label, value);
    weekDays.append(item);
  }
  const possible = habits.length * 7;
  const percent = possible ? Math.round(total / possible * 100) : 0;
  weeklyBar.value = percent;
  weeklySummary.textContent = total + " of " + possible + " possible completions this week (" + percent + "%).";
}

function render() {
  const today = new Date();
  displayedDay = dateKey(today);
  document.querySelector("#date").textContent = today.toLocaleDateString(undefined, {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  habitList.replaceChildren();
  if (habits.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "No habits yet. Add your first habit above.";
    habitList.append(empty);
  }
  for (const habit of habits) {
    const item = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const name = document.createElement("span");
    const streak = document.createElement("span");
    checkbox.type = "checkbox";
    checkbox.checked = habit.completedDates.includes(displayedDay);
    name.textContent = habit.name;
    streak.className = "streak";
    const showStreak = () => {
      const days = getStreak(habit, today);
      streak.textContent = "Streak: " + days + (days === 1 ? " day" : " days");
    };
    showStreak();
    checkbox.addEventListener("change", () => {
      const key = dateKey(new Date());
      if (key !== displayedDay) { render(); return; }
      if (checkbox.checked && !habit.completedDates.includes(key)) habit.completedDates.push(key);
      if (!checkbox.checked) habit.completedDates = habit.completedDates.filter(day => day !== key);
      saveHabits();
      showStreak();
      showWeekly(today);
    });
    label.append(checkbox, name);
    item.append(label, streak);
    habitList.append(item);
  }
  showWeekly(today);
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    message.textContent = "Enter a habit name.";
    return;
  }
  habits.push({ name, completedDates: [] });
  saveHabits();
  nameInput.value = "";
  render();
  nameInput.focus();
});

loadHabits();
render();
setInterval(() => {
  if (dateKey(new Date()) !== displayedDay) render();
}, 60000);
