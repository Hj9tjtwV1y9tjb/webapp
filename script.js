// =====================================
// Supabase 연결 설정
// =====================================

const SUPABESE_URL = "https://zcnhkgwpnpvijowwjspz.supabase.co";
const SUPABESE_KEY = "sb_publishable_zt8JxBZN_EgWEWilPxNJsA_C24-wwWD";

let DB = null;
let currentUser = null;
let isSignUpMode = false;
let isAdding = false;
let isDeleting = false;
let isLoading = false;
let loadVersion = 0;
let loadError = "";


// =====================================
// 로그인 / 회원가입 요소
// =====================================

const authScreen = document.getElementById("authScreen");
const appScreen = document.getElementById("appScreen");

const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");

const authSubmitButton = document.getElementById("authSubmitButton");
const authToggleButton = document.getElementById("authToggleButton");
const authDescription = document.getElementById("authDescription");
const authMessage = document.getElementById("authMessage");

const logoutButton = document.getElementById("logoutButton");

authForm.noValidate = true;


// =====================================
// 가계부 요소
// =====================================

const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const contentInput = document.getElementById("content");
const amountInput = document.getElementById("amount");

const addButton = document.getElementById("addButton");
const transactionList = document.getElementById("transactionList");

const totalIncomeElement = document.getElementById("totalIncome");
const totalExpenseElement = document.getElementById("totalExpense");
const balanceElement = document.getElementById("balance");
const balanceWarning = document.getElementById("balanceWarning");

const totalCountElement = document.getElementById("totalCount");
const incomeCountElement = document.getElementById("incomeCount");
const expenseCountElement = document.getElementById("expenseCount");

const deleteAllButton = document.getElementById("deleteAllButton");

// 기존 등록 버튼 문구 저장
const originalAddButtonText = addButton.textContent;


// =====================================
// 카테고리 및 이모지
// =====================================

const categories = {
  "수입": {
    "월급": "💰",
    "용돈": "🎁",
    "기타": "📦"
  },

  "지출": {
    "식비": "🍚",
    "교통": "🚌",
    "쇼핑": "🛍️",
    "생활": "🏠",
    "기타": "📦"
  }
};

let transactions = [];


// =====================================
// 영어 오류 메시지 한국어로 변경
// =====================================

function translateAuthError(error) {

  const message = error.message || "";
  const lowerMessage = message.toLowerCase();
  const code = error.code || "";

  if (
    code === "invalid_credentials" ||
    lowerMessage.includes("invalid login credentials")
  ) {
    return "이메일 또는 비밀번호가 틀렸습니다.";
  }

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    lowerMessage.includes("user already registered") ||
    lowerMessage.includes("email already exists")
  ) {
    return "이미 가입한 이메일입니다.";
  }

  if (
    lowerMessage.includes("password should be at least 6 characters") ||
    lowerMessage.includes("password must be at least 6 characters")
  ) {
    return "비밀번호는 6자 이상 입력해주세요.";
  }

  return message;
}


// =====================================
// 인증 메시지 표시
// =====================================

function showAuthMessage(message, type = "") {

  authMessage.textContent = message;
  authMessage.className = "auth-message";

  if (type) {
    authMessage.classList.add(type);
  }
}


// =====================================
// 로그인 화면 표시
// =====================================

function showAuthScreen() {

  authScreen.hidden = false;
  appScreen.hidden = true;

  const userEmail = document.getElementById("userEmail");

  if (userEmail) {
    userEmail.textContent = "";
  }
}


// =====================================
// 가계부 화면 및 이메일 표시
// =====================================

function showAppScreen(user) {

  authScreen.hidden = true;
  appScreen.hidden = false;

  let userEmail = document.getElementById("userEmail");

  if (!userEmail) {

    const title = appScreen.querySelector("h1");

    const titleGroup = document.createElement("div");

    titleGroup.style.display = "flex";
    titleGroup.style.flexDirection = "column";
    titleGroup.style.alignItems = "flex-start";

    title.parentNode.insertBefore(titleGroup, title);

    titleGroup.appendChild(title);

    title.style.margin = "0";

    userEmail = document.createElement("p");

    userEmail.id = "userEmail";
    userEmail.style.fontSize = "12px";
    userEmail.style.color = "#8493a2";
    userEmail.style.margin = "5px 0 0";

    titleGroup.appendChild(userEmail);
  }

  userEmail.textContent = user.email || "";
}


// =====================================
// 로그인 / 회원가입 화면 전환
// =====================================

function toggleAuthMode() {

  isSignUpMode = !isSignUpMode;

  showAuthMessage("");

  if (isSignUpMode) {

    authDescription.textContent =
      "이메일로 새 계정을 만들어보세요.";

    authSubmitButton.textContent = "회원가입";

    authToggleButton.textContent =
      "이미 계정이 있으신가요? 로그인";

  } else {

    authDescription.textContent =
      "로그인하고 가계부를 관리하세요.";

    authSubmitButton.textContent = "로그인";

    authToggleButton.textContent =
      "계정이 없으신가요? 회원가입";
  }
}

authToggleButton.addEventListener("click", function(event) {

  event.preventDefault();

  toggleAuthMode();
});


// =====================================
// 로그인 / 회원가입 실행
// =====================================

authForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  const email = authEmail.value.trim();
  const password = authPassword.value;

  if (!email || !password) {

    showAuthMessage(
      "이메일과 비밀번호를 모두 입력해주세요",
      "error"
    );

    return;
  }

  if (isSignUpMode && password.length < 6) {

    showAuthMessage(
      "비밀번호는 6자 이상 입력해주세요.",
      "error"
    );

    return;
  }

  if (!authEmail.validity.valid) {

    showAuthMessage(
      "올바른 이메일 주소를 입력해주세요.",
      "error"
    );

    return;
  }

  if (!DB) {

    showAuthMessage(
      "Supabase URL과 API 키를 확인해주세요.",
      "error"
    );

    return;
  }

  authSubmitButton.disabled = true;
  authToggleButton.disabled = true;

  showAuthMessage("");

  try {

    // 회원가입
    if (isSignUpMode) {

      const { data, error } = await DB.auth.signUp({
        email: email,
        password: password
      });

      if (error) throw error;

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {

        showAuthMessage(
          "이미 가입한 이메일입니다.",
          "error"
        );

        return;
      }

      if (data.user && !data.session) {

        showAuthMessage(
          "회원가입이 완료되었습니다. 이메일 인증을 완료해주세요.",
          "success"
        );
      }

      authPassword.value = "";

    } else {

      // 로그인
      const { error } = await DB.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) throw error;

      authPassword.value = "";
    }

  } catch (error) {

    showAuthMessage(
      translateAuthError(error),
      "error"
    );

    console.error(error);

  } finally {

    authSubmitButton.disabled = false;
    authToggleButton.disabled = false;
  }
});


// =====================================
// 버튼 상태 관리
// =====================================

function updateButtonStates() {

  // 조회, 저장, 삭제 중 등록 버튼 잠금
  addButton.disabled =
    isLoading || isAdding || isDeleting;

  // 저장 중일 때만 버튼 문구 변경
  addButton.textContent =
    isAdding ? "저장 중..." : originalAddButtonText;

  // 전체 삭제 버튼 상태 관리
  if (deleteAllButton) {

    deleteAllButton.disabled =
      isLoading || isAdding || isDeleting;
  }

  // 개별 삭제 버튼 상태 관리
  const deleteButtons =
    transactionList.querySelectorAll(".delete-button");

  deleteButtons.forEach(button => {

    button.disabled =
      isLoading || isAdding || isDeleting;
  });
}


// =====================================
// 목록 불러오기 상태 관리
// =====================================

function setLoadingState(loading) {

  isLoading = loading;

  renderTransactions();

  updateButtonStates();
}


// =====================================
// Supabase에서 내역 불러오기
// =====================================

async function loadTransactions() {

  if (!DB || !currentUser) return;

  const userId = currentUser.id;
  const requestVersion = ++loadVersion;

  loadError = "";

  // 불러오는 중 표시
  setLoadingState(true);

  try {

    const { data, error } = await DB
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false });

    if (error) throw error;

    if (
      !currentUser ||
      currentUser.id !== userId ||
      requestVersion !== loadVersion
    ) {
      return;
    }

    // 데이터베이스 내역을 화면 표시용으로 변환
    transactions = (data || []).map(item => ({
      id: item.id,
      date: item.date,
      type: item.type,
      category: item.category,
      content: item.description,
      amount: Number(item.amount)
    }));

  } catch (error) {

    if (
      currentUser &&
      currentUser.id === userId &&
      requestVersion === loadVersion
    ) {

      loadError = "내역을 불러오지 못했어요.";

      alert("내역 조회 오류: " + error.message);
    }

    console.error(error);

  } finally {

    // 조회가 끝나면 불러오는 중 문구 제거
    if (
      currentUser &&
      currentUser.id === userId &&
      requestVersion === loadVersion
    ) {

      setLoadingState(false);
    }
  }
}


// =====================================
// 로그아웃
// =====================================

logoutButton.addEventListener("click", async function() {

  if (!DB) return;

  try {

    const { error } = await DB.auth.signOut();

    if (error) throw error;

    clearUserData();

    authPassword.value = "";

    showAuthMessage("");
    showAuthScreen();

  } catch (error) {

    alert("로그아웃 오류: " + error.message);
  }
});


// =====================================
// 사용자 내역 초기화
// =====================================

function clearUserData() {

  loadVersion++;

  currentUser = null;

  transactions = [];

  isLoading = false;
  loadError = "";

  contentInput.value = "";
  amountInput.value = "";

  renderTransactions();

  updateButtonStates();
}


// =====================================
// 로그인 상태 적용
// =====================================

function applySession(session) {

  if (!session || !session.user) {

    clearUserData();
    showAuthScreen();

    return;
  }

  const user = session.user;

  const userChanged =
    !currentUser || currentUser.id !== user.id;

  if (userChanged) {

    clearUserData();
  }

  currentUser = user;

  if (userChanged) {

    // 화면 표시 전에 로딩 상태 적용
    setLoadingState(true);
  }

  showAppScreen(currentUser);

  if (userChanged) {

    setTimeout(function() {

      if (currentUser && currentUser.id === user.id) {

        loadTransactions();
      }

    }, 0);
  }
}


// =====================================
// Supabase 연결 및 로그인 유지
// =====================================

async function initializeSupabase() {

  try {

    if (
      !window.supabase ||
      typeof window.supabase.createClient !== "function"
    ) {

      throw new Error(
        "Supabase CDN을 불러오지 못했습니다."
      );
    }

    if (!SUPABESE_URL || !SUPABESE_KEY) {

      throw new Error(
        "Supabase URL과 Publishable Key를 입력해주세요."
      );
    }

    DB = window.supabase.createClient(
      SUPABESE_URL,
      SUPABESE_KEY,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );

    DB.auth.onAuthStateChange(function(event, session) {

      applySession(session);
    });

  } catch (error) {

    showAuthScreen();

    showAuthMessage(
      error.message,
      "error"
    );

    alert("Supabase 연결 오류: " + error.message);

    console.error(error);
  }
}


// =====================================
// 오늘 날짜 설정
// =====================================

function setTodayDate() {

  const today = new Date();

  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);

  dateInput.value = localDate;
}

setTodayDate();


// =====================================
// 구분에 따라 카테고리 변경
// =====================================

function updateCategories() {

  const selectedType = typeInput.value;
  const categoryOptions = categories[selectedType];

  categoryInput.innerHTML = "";

  for (const category in categoryOptions) {

    const option = document.createElement("option");

    option.value = category;

    option.textContent =
      `${categoryOptions[category]} ${category}`;

    categoryInput.appendChild(option);
  }
}

typeInput.addEventListener("change", updateCategories);

updateCategories();


// =====================================
// 금액 표시 형식
// =====================================

function formatMoney(amount) {

  return amount.toLocaleString("ko-KR") + "원";
}


// =====================================
// 내역 건수 계산
// =====================================

function updateTransactionCounts() {

  const totalCount = transactions.length;

  const incomeCount = transactions.filter(
    item => item.type === "수입"
  ).length;

  const expenseCount = transactions.filter(
    item => item.type === "지출"
  ).length;

  totalCountElement.textContent =
    `내역 총 ${totalCount}건`;

  incomeCountElement.textContent =
    `수입 ${incomeCount}건`;

  expenseCountElement.textContent =
    `지출 ${expenseCount}건`;
}


// =====================================
// 총수입, 총지출, 잔액 계산
// =====================================

function updateSummary() {

  const totalIncome = transactions
    .filter(item => item.type === "수입")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpense = transactions
    .filter(item => item.type === "지출")
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = totalIncome - totalExpense;

  totalIncomeElement.textContent =
    formatMoney(totalIncome);

  totalExpenseElement.textContent =
    formatMoney(totalExpense);

  balanceElement.textContent =
    formatMoney(balance);

  balanceElement.classList.toggle(
    "expense",
    balance < 0
  );

  balanceWarning.style.display =
    balance < 0 ? "block" : "none";
}


// =====================================
// 내역 목록 표시
// =====================================

function renderTransactions() {

  updateTransactionCounts();

  // 1. 불러오는 중일 때
  if (isLoading) {

    transactionList.innerHTML = `
      <p class="empty-message">
        ⏳ 불러오는 중...
      </p>
    `;

    updateSummary();

    return;
  }

  // 2. 조회 실패 시
  if (loadError && transactions.length === 0) {

    transactionList.innerHTML = "";

    const errorMessage = document.createElement("p");

    errorMessage.className = "empty-message";
    errorMessage.textContent = loadError;

    transactionList.appendChild(errorMessage);

    updateSummary();

    return;
  }

  // 3. 조회 완료 후 내역이 없을 때
  if (transactions.length === 0) {

    transactionList.innerHTML = `
      <p class="empty-message">
        아직 내역이 없어요
      </p>
    `;

    updateSummary();

    return;
  }

  // 4. 내역이 있을 때
  const sortedTransactions = [...transactions].sort(
    (a, b) => {
      return b.date.localeCompare(a.date);
    }
  );

  transactionList.innerHTML = `
    <table class="transaction-table">
      <thead>
        <tr>
          <th>날짜</th>
          <th>구분</th>
          <th>카테고리</th>
          <th>내용</th>
          <th>금액</th>
          <th class="delete-cell">삭제</th>
        </tr>
      </thead>

      <tbody id="transactionBody"></tbody>
    </table>
  `;

  const transactionBody =
    document.getElementById("transactionBody");

  sortedTransactions.forEach(item => {

    const row = document.createElement("tr");

    // 날짜
    const dateCell = document.createElement("td");

    dateCell.textContent =
      item.date.replaceAll("-", ".");

    // 구분
    const typeCell = document.createElement("td");

    typeCell.textContent = item.type;

    typeCell.classList.add(
      item.type === "지출" ? "expense" : "income"
    );

    // 카테고리 및 이모지
    const categoryCell = document.createElement("td");

    const emoji =
      categories[item.type]?.[item.category] || "📦";

    categoryCell.textContent =
      `${emoji} ${item.category}`;

    // 내용
    const contentCell = document.createElement("td");

    contentCell.textContent = item.content;

    // 금액
    const amountCell = document.createElement("td");

    amountCell.classList.add("amount-cell");

    amountCell.textContent =
      item.type === "지출"
        ? `- ${formatMoney(item.amount)}`
        : `+ ${formatMoney(item.amount)}`;

    amountCell.classList.add(
      item.type === "지출" ? "expense" : "income"
    );

    // 개별 삭제 버튼
    const deleteCell = document.createElement("td");

    deleteCell.classList.add("delete-cell");

    const deleteButton = document.createElement("button");

    deleteButton.textContent = "삭제";
    deleteButton.classList.add("delete-button");
    deleteButton.type = "button";

    deleteButton.addEventListener("click", function() {

      deleteTransaction(item.id);
    });

    deleteCell.appendChild(deleteButton);

    row.appendChild(dateCell);
    row.appendChild(typeCell);
    row.appendChild(categoryCell);
    row.appendChild(contentCell);
    row.appendChild(amountCell);
    row.appendChild(deleteCell);

    transactionBody.appendChild(row);
  });

  updateSummary();

  updateButtonStates();
}


// =====================================
// Supabase에 내역 등록
// =====================================

async function addTransaction() {

  // 중복 저장 방지
  if (isAdding || isDeleting || isLoading) return;

  const date = dateInput.value;
  const type = typeInput.value;
  const category = categoryInput.value;

  const memo = contentInput.value.trim();

  const amount = Number(amountInput.value);

  if (
    !date ||
    !type ||
    !category ||
    !memo ||
    !amountInput.value ||
    amount <= 0
  ) {

    alert("모든 항목을 입력해주세요.");

    return;
  }

  if (!Number.isInteger(amount)) {

    alert("금액은 정수로 입력해주세요.");

    return;
  }

  if (!DB || !currentUser) {

    alert("로그인이 필요합니다.");

    return;
  }

  const userId = currentUser.id;

  // 저장 시작: 버튼 잠금 및 문구 변경
  isAdding = true;

  updateButtonStates();

  try {

    const { error } = await DB
      .from("transactions")
      .insert({
        user_id: userId,
        date: date,
        type: type,
        category: category,
        description: memo,
        amount: amount
      });

    if (error) throw error;

    if (!currentUser || currentUser.id !== userId) {
      return;
    }

    contentInput.value = "";
    amountInput.value = "";

    // 저장 후 목록 다시 불러오기
    await loadTransactions();

    if (currentUser && currentUser.id === userId) {

      contentInput.focus();
    }

  } catch (error) {

    alert("내역 등록 오류: " + error.message);

    console.error(error);

  } finally {

    // 성공 또는 실패와 관계없이 버튼 복구
    isAdding = false;

    updateButtonStates();
  }
}


// =====================================
// 등록 버튼 클릭
// =====================================

addButton.addEventListener("click", addTransaction);


// =====================================
// Enter 키로 내역 등록
// =====================================

document.addEventListener("keydown", function(event) {

  if (event.key !== "Enter") return;

  if (
    event.target === contentInput ||
    event.target === amountInput
  ) {

    event.preventDefault();

    addTransaction();
  }
});


// =====================================
// Supabase 개별 삭제
// =====================================

async function deleteTransaction(id) {

  if (isDeleting || isAdding || isLoading) return;

  if (!DB || !currentUser) {

    alert("로그인이 필요합니다.");

    return;
  }

  if (id === undefined || id === null) {

    alert("삭제할 내역의 ID를 찾을 수 없습니다.");

    return;
  }

  const userId = currentUser.id;

  isDeleting = true;

  updateButtonStates();

  try {

    const { data, error } = await DB
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {

      throw new Error(
        "삭제된 내역이 없습니다. 삭제 권한을 확인해주세요."
      );
    }

    if (currentUser && currentUser.id === userId) {

      await loadTransactions();
    }

  } catch (error) {

    alert("내역 삭제 오류: " + error.message);

    console.error(error);

  } finally {

    isDeleting = false;

    updateButtonStates();
  }
}


// =====================================
// Supabase 전체 삭제
// =====================================

async function deleteAllTransactions() {

  if (isDeleting || isAdding || isLoading) return;

  if (!DB || !currentUser) {

    alert("로그인이 필요합니다.");

    return;
  }

  if (transactions.length === 0) {

    alert("삭제할 내역이 없습니다.");

    return;
  }

  if (!confirm("모든 내역을 삭제하시겠습니까?")) {

    return;
  }

  const userId = currentUser.id;

  isDeleting = true;

  updateButtonStates();

  try {

    const { error, count } = await DB
      .from("transactions")
      .delete({ count: "exact" })
      .eq("user_id", userId);

    if (error) throw error;

    if (count === 0) {

      throw new Error(
        "삭제된 내역이 없습니다. 삭제 권한을 확인해주세요."
      );
    }

    if (currentUser && currentUser.id === userId) {

      await loadTransactions();
    }

  } catch (error) {

    alert("전체 삭제 오류: " + error.message);

    console.error(error);

  } finally {

    isDeleting = false;

    updateButtonStates();
  }
}


// =====================================
// 전체 삭제 버튼 연결
// =====================================

if (deleteAllButton) {

  deleteAllButton.addEventListener(
    "click",
    deleteAllTransactions
  );
}


// =====================================
// 처음 화면 표시 및 Supabase 연결
// =====================================

renderTransactions();

updateButtonStates();

initializeSupabase();