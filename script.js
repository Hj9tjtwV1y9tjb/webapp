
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

// 내역 건수 요소
const totalCountElement = document.getElementById("totalCount");
const incomeCountElement = document.getElementById("incomeCount");
const expenseCountElement = document.getElementById("expenseCount");

// 전체 삭제 버튼
const deleteAllButton = document.getElementById("deleteAllButton");

// 카테고리 및 이모지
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

// 내역 데이터 저장
let transactions = [];
let nextId = 1;

// 오늘 날짜 설정
function setTodayDate() {
  const today = new Date();
  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);

  dateInput.value = localDate;
}

setTodayDate();

// 구분에 따라 카테고리 변경
function updateCategories() {
  const selectedType = typeInput.value;
  const categoryOptions = categories[selectedType];

  categoryInput.innerHTML = "";

  for (const category in categoryOptions) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = `${categoryOptions[category]} ${category}`;
    categoryInput.appendChild(option);
  }
}

typeInput.addEventListener("change", updateCategories);
updateCategories();

// 금액 포맷
function formatMoney(amount) {
  return amount.toLocaleString("ko-KR") + "원";
}

// 내역 건수 계산 및 표시
function updateTransactionCounts() {
  const totalCount = transactions.length;

  const incomeCount = transactions.filter(
    item => item.type === "수입"
  ).length;

  const expenseCount = transactions.filter(
    item => item.type === "지출"
  ).length;

  totalCountElement.textContent = `내역 총 ${totalCount}건`;
  incomeCountElement.textContent = `수입 ${incomeCount}건`;
  expenseCountElement.textContent = `지출 ${expenseCount}건`;
}

// 총수입, 총지출, 잔액 계산
function updateSummary() {
  const totalIncome = transactions
    .filter(item => item.type === "수입")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpense = transactions
    .filter(item => item.type === "지출")
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = totalIncome - totalExpense;

  totalIncomeElement.textContent = formatMoney(totalIncome);
  totalExpenseElement.textContent = formatMoney(totalExpense);
  balanceElement.textContent = formatMoney(balance);

  balanceElement.classList.toggle("expense", balance < 0);

  // 지출이 수입보다 많을 때 경고
  balanceWarning.style.display = balance < 0 ? "block" : "none";
}

// 내역 목록 표시
function renderTransactions() {
  // 내역 건수 갱신
  updateTransactionCounts();

  // 내역이 없을 때
  if (transactions.length === 0) {
    transactionList.innerHTML = `
      <p class="empty-message">아직 내역이 없어요</p>
    `;

    updateSummary();
    return;
  }

  // 날짜 최신순 정렬
  const sortedTransactions = [...transactions].sort((a, b) => {
    return b.date.localeCompare(a.date) || a.id - b.id;
  });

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

  const transactionBody = document.getElementById("transactionBody");

  sortedTransactions.forEach(item => {
    const row = document.createElement("tr");

    // 날짜
    const dateCell = document.createElement("td");
    dateCell.textContent = item.date.replaceAll("-", "." );

    // 구분
    const typeCell = document.createElement("td");
    typeCell.textContent = item.type;
    typeCell.classList.add(item.type === "지출" ? "expense" : "income");

    // 카테고리 + 이모지
    const categoryCell = document.createElement("td");
    const emoji = categories[item.type][item.category] || "📦";
    categoryCell.textContent = `${emoji} ${item.category}`;

    // 내용
    const contentCell = document.createElement("td");
    contentCell.textContent = item.content;

    // 금액
    const amountCell = document.createElement("td");
    amountCell.classList.add("amount-cell");

    amountCell.textContent = item.type === "지출"
      ? `- ${formatMoney(item.amount)}`
      : `+ ${formatMoney(item.amount)}`;

    amountCell.classList.add(item.type === "지출" ? "expense" : "income");

    // 개별 삭제 버튼
    const deleteCell = document.createElement("td");
    deleteCell.classList.add("delete-cell");

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "삭제";
    deleteButton.classList.add("delete-button");
    deleteButton.type = "button";

    deleteButton.addEventListener("click", function () {
      transactions = transactions.filter(
        transaction => transaction.id !== item.id
      );

      renderTransactions();
    });

    deleteCell.appendChild(deleteButton);

    // 행 구성
    row.appendChild(dateCell);
    row.appendChild(typeCell);
    row.appendChild(categoryCell);
    row.appendChild(contentCell);
    row.appendChild(amountCell);
    row.appendChild(deleteCell);

    transactionBody.appendChild(row);
  });

  // 합계 갱신
  updateSummary();
}

// 내역 등록 함수
function addTransaction() {
  const date = dateInput.value;
  const type = typeInput.value;
  const category = categoryInput.value;
  const content = contentInput.value.trim();
  const amount = Number(amountInput.value);

  // 모든 항목 입력 확인
  if (
    !date ||
    !type ||
    !category ||
    !content ||
    !amountInput.value ||
    amount <= 0
  ) {
    alert("모든 항목을 입력해주세요.");
    return;
  }

  // 내역 데이터 생성
  const newTransaction = {
    id: nextId++,
    date: date,
    type: type,
    category: category,
    content: content,
    amount: amount
  };

  // 내역 추가
  transactions.push(newTransaction);

  // 화면 갱신
  renderTransactions();

  // 내용과 금액 초기화
  contentInput.value = "";
  amountInput.value = "";

  // 내용 입력칸으로 커서 이동
  contentInput.focus();
}

// 등록 버튼 클릭
addButton.addEventListener("click", addTransaction);

// Enter 키 입력 시 내역 등록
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

// 전체 삭제 기능
function deleteAllTransactions() {
  if (transactions.length === 0) {
    alert("삭제할 내역이 없습니다.");
    return;
  }

  const confirmDelete = confirm("모든 내역을 삭제하시겠습니까?");

  if (!confirmDelete) return;

  // 내역 데이터 초기화
  transactions = [];
  nextId = 1;

  // 모든 화면 갱신
  renderTransactions();
}

// 전체 삭제 버튼 연결
if (deleteAllButton) {
  deleteAllButton.addEventListener("click", deleteAllTransactions);
} else {
  console.error("전체 삭제 버튼을 찾을 수 없습니다.");
}

// 처음 화면 표시
renderTransactions();
