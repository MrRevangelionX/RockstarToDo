// ============ FUNCIONES DE REASIGNACIÓN ============

// Mostrar modal de solicitudes
function showRequestsModal() {
    document.getElementById('requestsModal').style.display = 'flex';
}

// Cerrar modal de solicitudes
function closeRequestsModal() {
    document.getElementById('requestsModal').style.display = 'none';
}

// Confirmar reasignación
async function confirmReassignment(requestId) {
    const requestCard = document.querySelector(`[data-request-id="${requestId}"]`);
    const input = requestCard.querySelector('.confirmation-input');
    const code = input.value.trim();

    if (!code) {
        alert('Por favor ingresa tu código de confirmación');
        return;
    }

    try {
        const response = await fetch(`/api/reassignment/${requestId}/confirm`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ confirmationCode: code })
        });

        const data = await response.json();

        if (data.success) {
            alert('Tarjeta reasignada exitosamente');
            location.reload();
        } else {
            alert(data.error || 'Error al confirmar la reasignación');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al confirmar la reasignación');
    }
}

// Rechazar reasignación
async function rejectReassignment(requestId) {
    if (!confirm('¿Estás seguro de rechazar esta solicitud?')) {
        return;
    }

    try {
        const response = await fetch(`/api/reassignment/${requestId}/reject`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        const data = await response.json();

        if (data.success) {
            location.reload();
        } else {
            alert('Error al rechazar la solicitud');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al rechazar la solicitud');
    }
}

// ============ FUNCIONES DE TARJETAS ============

// Mostrar formulario para agregar tarjeta
function showAddForm(boardId) {
    const form = document.getElementById(`form-${boardId}`);
    const btn = form.nextElementSibling;
    form.style.display = 'flex';
    btn.style.display = 'none';
    form.querySelector('[data-card-title-input]').focus();
}

// Cancelar agregar tarjeta
function cancelAdd(boardId) {
    const form = document.getElementById(`form-${boardId}`);
    const btn = form.nextElementSibling;
    form.style.display = 'none';
    btn.style.display = 'flex';
    form.querySelector('.new-card-title').value = '';
    form.querySelector('.new-card-description').value = '';
}

// Agregar nueva tarjeta
async function addCard(boardId) {
    const form = document.getElementById(`form-${boardId}`);
    const title = form.querySelector('.new-card-title').value.trim();
    const description = form.querySelector('.new-card-description').value.trim();

    if (!title) {
        alert('Por favor ingresa un título para la tarjeta');
        return;
    }

    try {
        const response = await fetch('/api/cards', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                description: description,
                boardId: boardId,
                assignedToUserId: null
            })
        });

        const data = await response.json();

        if (data.success) {
            location.reload();
        } else {
            alert('Error al crear la tarjeta');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al crear la tarjeta');
    }
}

// Modo edición de tarjeta
function editCard(cardId) {
    const card = document.querySelector(`[data-card-id="${cardId}"]`);
    const titleElement = card.querySelector('[data-card-title]');
    const titleInputElement = card.querySelector('.card-title-input');
    const descElement = card.querySelector('[data-card-description]');
    const descInputElement = card.querySelector('.card-description-input');
    const editBtn = card.querySelector('.btn-edit');
    const saveBtn = card.querySelector('.btn-save');

    titleElement.style.display = 'none';
    titleInputElement.style.display = 'block';

    if (descElement && descInputElement) {
        descElement.style.display = 'none';
        descInputElement.style.display = 'block';
    }

    editBtn.style.display = 'none';
    saveBtn.style.display = 'flex';
    titleInputElement.focus();
}

// Guardar tarjeta editada
async function saveCard(cardId) {
    const card = document.querySelector(`[data-card-id="${cardId}"]`);
    const titleInputElement = card.querySelector('.card-title-input');
    const descInputElement = card.querySelector('.card-description-input');
    const title = titleInputElement.value.trim();
    const description = descInputElement ? descInputElement.value.trim() : '';

    if (!title) {
        alert('El título no puede estar vacío');
        return;
    }

    try {
        const response = await fetch(`/api/cards/${cardId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                description: description
            })
        });

        const data = await response.json();

        if (data.success) {
            location.reload();
        } else {
            alert('Error al actualizar la tarjeta');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al actualizar la tarjeta');
    }
}

// Eliminar tarjeta
async function deleteCard(cardId) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta tarjeta? Se eliminarán todas sus tareas.')) {
        return;
    }

    try {
        const response = await fetch(`/api/cards/${cardId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        const data = await response.json();

        if (data.success) {
            const card = document.querySelector(`[data-card-id="${cardId}"]`);
            card.style.transition = 'all 0.3s';
            card.style.opacity = '0';
            card.style.transform = 'scale(0.8)';
            setTimeout(() => {
                card.remove();
            }, 300);
        } else {
            alert('Error al eliminar la tarjeta');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar la tarjeta');
    }
}

// Mover tarjeta a otro tablero
async function moveCard(cardId, newBoardId) {
    try {
        const response = await fetch(`/api/cards/${cardId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ boardId: newBoardId })
        });

        const data = await response.json();

        if (data.success) {
            location.reload();
        } else {
            alert('Error al mover la tarjeta');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al mover la tarjeta');
    }
}

// ============ FUNCIONES DE TAREAS ============

// Mostrar formulario para agregar tarea
function showAddTaskForm(cardId) {
    const card = document.querySelector(`[data-card-id="${cardId}"]`);
    const form = card.querySelector('[data-add-task-form]');
    const btn = card.querySelector('.btn-add-task');

    form.style.display = 'flex';
    btn.style.display = 'none';

    const input = form.querySelector('[data-task-input]');
    input.focus();
}

// Cancelar agregar tarea
function cancelAddTask(cardId) {
    const card = document.querySelector(`[data-card-id="${cardId}"]`);
    const form = card.querySelector('[data-add-task-form]');
    const btn = card.querySelector('.btn-add-task');
    const input = form.querySelector('[data-task-input]');

    form.style.display = 'none';
    btn.style.display = 'flex';
    input.value = '';
}

// Agregar nueva tarea
async function addTask(cardId) {
    const card = document.querySelector(`[data-card-id="${cardId}"]`);
    const input = card.querySelector('[data-task-input]');
    const taskText = input.value.trim();

    if (!taskText) {
        alert('Por favor ingresa el texto de la tarea');
        return;
    }

    try {
        const response = await fetch(`/api/cards/${cardId}/tasks`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ taskText: taskText })
        });

        const data = await response.json();

        if (data.success) {
            location.reload();
        } else {
            alert('Error al agregar la tarea');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al agregar la tarea');
    }
}

// Marcar tarea como completada/incompleta
async function toggleTask(taskId) {
    try {
        const response = await fetch(`/api/tasks/${taskId}/toggle`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        const data = await response.json();

        if (data.success) {
            const taskItem = document.querySelector(`[data-task-id="${taskId}"]`);
            if (data.isCompleted) {
                taskItem.classList.add('completed');
            } else {
                taskItem.classList.remove('completed');
            }

            // Actualizar la barra de progreso
            setTimeout(() => {
                location.reload();
            }, 300);
        } else {
            alert('Error al actualizar la tarea');
            location.reload();
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al actualizar la tarea');
        location.reload();
    }
}

// Eliminar tarea
async function deleteTask(taskId) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${taskId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        const data = await response.json();

        if (data.success) {
            const taskItem = document.querySelector(`[data-task-id="${taskId}"]`);
            taskItem.style.transition = 'all 0.3s';
            taskItem.style.opacity = '0';
            taskItem.style.transform = 'translateX(-20px)';
            setTimeout(() => {
                location.reload();
            }, 300);
        } else {
            alert('Error al eliminar la tarea');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar la tarea');
    }
}

// ============ EVENT LISTENERS ============

document.addEventListener('DOMContentLoaded', function () {
    // Reasignar tarjeta cuando cambia el select
    const selects = document.querySelectorAll('.select-assigned');

    selects.forEach(select => {
        select.addEventListener('change', async function () {
            const cardId = this.getAttribute('data-card-id');
            const newAssignedId = this.value;
            const currentValue = this.value;

            // Confirmar la reasignación
            const confirmed = confirm('¿Deseas solicitar la reasignación de esta tarjeta? El usuario deberá confirmar con su código.');

            if (!confirmed) {
                // Restaurar el valor anterior
                location.reload();
                return;
            }

            try {
                const response = await fetch(`/api/cards/${cardId}/request-reassign`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ toUserId: newAssignedId })
                });

                const data = await response.json();

                if (data.success) {
                    alert(data.message);
                    location.reload();
                } else {
                    alert(data.error || 'Error al solicitar la reasignación');
                    location.reload();
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Error al solicitar la reasignación');
                location.reload();
            }
        });
    });

    // Permitir agregar tarjeta con Ctrl+Enter
    document.querySelectorAll('.new-card-title').forEach(input => {
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.ctrlKey) {
                const boardId = this.closest('.board').getAttribute('data-board-id');
                addCard(parseInt(boardId));
            }
        });
    });

    // Permitir guardar edición con Enter (título)
    document.querySelectorAll('.card-title-input').forEach(input => {
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const cardId = this.closest('.card').getAttribute('data-card-id');
                saveCard(parseInt(cardId));
            }
            if (e.key === 'Escape') {
                location.reload();
            }
        });
    });

    // Permitir agregar tarea con Enter
    document.querySelectorAll('[data-task-input]').forEach(input => {
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const cardId = this.closest('.card').getAttribute('data-card-id');
                addTask(parseInt(cardId));
            }
            if (e.key === 'Escape') {
                const cardId = this.closest('.card').getAttribute('data-card-id');
                cancelAddTask(parseInt(cardId));
            }
        });
    });
});