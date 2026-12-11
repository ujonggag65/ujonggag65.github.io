// 사용자가 직접 입력한 습관 목록을 브라우저에 저장해요.
    let habits = [];
    try { habits = JSON.parse(localStorage.getItem("daily-rhythm-habits") || "[]"); }
    catch (error) { habits = []; }

    const today = new Date();
    const dateKey = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
    const storageKey = `daily-rhythm-${dateKey}`;
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    const checked = { ...saved };

    document.getElementById("todayDate").textContent = new Intl.DateTimeFormat("ko-KR", {
      year: "numeric", month: "long", day: "numeric", weekday: "long"
    }).format(today);

    const habitList = document.getElementById("habitList");
    const monthCursor = new Date(today.getFullYear(), today.getMonth(), 1);

    function renderHabits() {
      habitList.innerHTML = "";
      if (habits.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-habits";
        empty.textContent = "아직 습관이 없어요. 위 입력창에 나만의 습관을 적어 추가해 보세요.";
        habitList.appendChild(empty);
        return;
      }

      habits.forEach((habit) => {
        const row = document.createElement("div");
        row.className = "habit";
        row.dataset.id = habit.id;

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = `check-${habit.id}`;
        checkbox.checked = Boolean(checked[habit.id]);
        checkbox.setAttribute("aria-label", `${habit.name} 완료`);

        const icon = document.createElement("span");
        icon.className = "habit-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "✦";

        const name = document.createElement("label");
        name.className = "habit-name";
        name.htmlFor = checkbox.id;
        name.textContent = habit.name;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-habit";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `${habit.name} 삭제`);

        row.append(checkbox, icon, name, remove);
        row.classList.toggle("is-done", checkbox.checked);
        habitList.appendChild(row);

        checkbox.addEventListener("change", () => {
          checked[habit.id] = checkbox.checked;
          row.classList.toggle("is-done", checkbox.checked);
          localStorage.setItem(storageKey, JSON.stringify(checked));
          updateProgress();
        });

        remove.addEventListener("click", () => {
          habits = habits.filter((item) => item.id !== habit.id);
          localStorage.setItem("daily-rhythm-habits", JSON.stringify(habits));
          delete checked[habit.id];
          localStorage.setItem(storageKey, JSON.stringify(checked));
          renderHabits();
          updateProgress();
        });
      });
    }

    renderHabits();

    document.getElementById("habitForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = document.getElementById("newHabitInput");
      const name = input.value.trim();
      if (!name) return;
      habits.push({ id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name });
      localStorage.setItem("daily-rhythm-habits", JSON.stringify(habits));
      input.value = "";
      renderHabits();
      updateProgress();
      input.focus();
    });

    function updateProgress() {
      const done = habits.filter((habit) => checked[habit.id]).length;
      const percent = habits.length ? Math.round((done / habits.length) * 100) : 0;
      document.getElementById("percent").textContent = `${percent}%`;
      document.getElementById("count").textContent = `${done} / ${habits.length} 완료`;
      document.getElementById("progressBar").style.width = `${percent}%`;
      document.querySelector('[role="progressbar"]').setAttribute("aria-valuenow", percent);
      document.getElementById("message").textContent = habits.length === 0
        ? "먼저 나만의 습관을 추가해 보세요."
        : percent === 100
          ? "오늘의 습관을 모두 완료했어요! 정말 멋져요 🎉"
          : done > 0 ? "좋아요! 꾸준히 이어가고 있어요 🌿" : "작은 체크 하나부터 시작해 볼까요?";
      renderCalendar();
    }

    function makeDateKey(year, monthIndex, day) {
      return [year, String(monthIndex + 1).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
    }

    function readDayRecord(key) {
      try { return JSON.parse(localStorage.getItem(`daily-rhythm-${key}`) || "{}"); }
      catch (error) { return {}; }
    }

    function renderCalendar() {
      const year = monthCursor.getFullYear();
      const month = monthCursor.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const firstWeekday = new Date(year, month, 1).getDay();
      const currentMonth = year === today.getFullYear() && month === today.getMonth();
      const futureMonth = new Date(year, month, 1) > new Date(today.getFullYear(), today.getMonth(), 1);
      const elapsedDays = futureMonth ? 0 : (currentMonth ? today.getDate() : daysInMonth);
      const grid = document.getElementById("calendarGrid");
      grid.innerHTML = "";

      document.getElementById("monthHeading").textContent = new Intl.DateTimeFormat("ko-KR", {
        year: "numeric", month: "long"
      }).format(monthCursor);
      document.getElementById("nextMonth").disabled = currentMonth || futureMonth;

      for (let i = 0; i < firstWeekday; i++) {
        const blank = document.createElement("div");
        blank.setAttribute("aria-hidden", "true");
        grid.appendChild(blank);
      }

      let checkedTotal = 0;
      for (let day = 1; day <= daysInMonth; day++) {
        const key = makeDateKey(year, month, day);
        const record = readDayRecord(key);
        const done = habits.filter((habit) => record[habit.id]).length;
        const isFuture = futureMonth || (currentMonth && day > today.getDate());
        const percent = isFuture ? null : (habits.length ? Math.round((done / habits.length) * 100) : 0);
        if (!isFuture) checkedTotal += done;

        const cell = document.createElement("div");
        cell.className = "calendar-day";
        if (percent === 100) cell.classList.add("is-full");
        else if (percent > 0) cell.classList.add("is-partial");
        if (isFuture) cell.classList.add("is-future");
        if (key === dateKey) cell.classList.add("is-today");
        cell.setAttribute("aria-label", isFuture ? `${day}일, 아직 날짜가 되지 않았습니다` : `${day}일, 완료율 ${percent}%`);
        cell.innerHTML = `<span class="day-number">${day}</span><span class="day-percent">${isFuture ? "·" : `${percent}%`}</span>`;
        grid.appendChild(cell);
      }

      const denominator = habits.length * elapsedDays;
      const monthPercent = denominator ? Math.round((checkedTotal / denominator) * 100) : 0;
      document.getElementById("monthPercent").textContent = `${monthPercent}%`;
      document.getElementById("monthDetail").textContent = habits.length === 0
        ? "습관을 추가하면 성공률이 표시돼요"
        : elapsedDays
          ? `${elapsedDays}일 기준 · ${checkedTotal}/${denominator}개 습관 완료`
          : "아직 기록 기간이 시작되지 않았어요";
    }

    document.getElementById("prevMonth").addEventListener("click", () => {
      monthCursor.setMonth(monthCursor.getMonth() - 1);
      renderCalendar();
    });
    document.getElementById("nextMonth").addEventListener("click", () => {
      monthCursor.setMonth(monthCursor.getMonth() + 1);
      renderCalendar();
    });

    document.getElementById("resetButton").addEventListener("click", () => {
      habits.forEach((habit) => { checked[habit.id] = false; });
      localStorage.removeItem(storageKey);
      habitList.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
        checkbox.checked = false;
        checkbox.closest(".habit").classList.remove("is-done");
      });
      updateProgress();
    });

    updateProgress();
