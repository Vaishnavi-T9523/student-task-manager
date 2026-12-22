
const input = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");

addBtn.addEventListener("click", function() {

    const task = input.value.trim();

    if (task === "") {
        alert("Please enter a task!");
        return;
    }

    const li = document.createElement("li");
    li.textContent = task + " ";

    const doneBtn = document.createElement("button");
    doneBtn.textContent = "Complete";

    doneBtn.onclick = function() {
        li.style.textDecoration = "line-through";
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";

    deleteBtn.onclick = function() {
        li.remove();
    };

    li.appendChild(doneBtn);
    li.appendChild(deleteBtn);

    taskList.appendChild(li);
    input.value = "";
});
