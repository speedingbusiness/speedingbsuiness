document.addEventListener('DOMContentLoaded', () => {
    // ---- Theme Logic (Admin Setup) ----
    const themeSelect = document.getElementById('theme-select');
    
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'cny';
    themeSelect.value = savedTheme;
    
    if (savedTheme === 'default') {
        document.documentElement.setAttribute('data-theme', 'default');
    }

    themeSelect.addEventListener('change', (e) => {
        const selectedTheme = e.target.value;
        if (selectedTheme === 'default') {
            document.documentElement.setAttribute('data-theme', 'default');
            localStorage.setItem('theme', 'default');
        } else {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('theme', 'cny');
        }
    });

    // ---- Login Logic ----
    const loginOverlay = document.getElementById('login-overlay');
    const dashboard = document.getElementById('admin-dashboard');
    const loginBtn = document.getElementById('login-btn');
    const passwordInput = document.getElementById('admin-password');
    const errorMsg = document.getElementById('login-error');

    let inactivityTimer;
    const INACTIVITY_LIMIT_MS = 5 * 60 * 1000; // 5 minutes

    // Always require login on page load
    loginOverlay.style.display = 'flex';
    dashboard.classList.add('hidden');

    function resetInactivityTimer() {
        clearTimeout(inactivityTimer);
        // Only run the timer if the user is currently logged in
        if (!dashboard.classList.contains('hidden')) {
            inactivityTimer = setTimeout(() => {
                // Logout the user after 5 mins of inactivity
                loginOverlay.style.display = 'flex';
                dashboard.classList.add('hidden');
                passwordInput.value = '';
                errorMsg.innerText = 'Session expired due to inactivity.';
            }, INACTIVITY_LIMIT_MS);
        }
    }

    loginBtn.addEventListener('click', () => {
        if (passwordInput.value === 'admin123') {
            loginOverlay.style.display = 'none';
            dashboard.classList.remove('hidden');
            errorMsg.innerText = '';
            window.loadAdminDataForDashboard();
            resetInactivityTimer();
        } else {
            errorMsg.innerText = 'Incorrect password.';
        }
    });

    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') loginBtn.click();
    });

    // Listen for activity to reset the timer
    document.addEventListener('mousemove', resetInactivityTimer);
    document.addEventListener('keypress', resetInactivityTimer);
    document.addEventListener('click', resetInactivityTimer);
    document.addEventListener('scroll', resetInactivityTimer);

    // ---- Admin Dashboard Views & Logic ----
    
    // View Switcher
    const viewBtns = document.querySelectorAll('[data-view]');
    const views = document.querySelectorAll('.admin-view');

    viewBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Remove active from all buttons
            document.querySelectorAll('.nav-btn, .dropdown-btn').forEach(b => b.classList.remove('active'));
            
            // Add active to clicked button (and its parent if inside dropdown)
            const target = e.target;
            target.classList.add('active');
            if(target.classList.contains('dropdown-btn')) {
                target.closest('.nav-item').querySelector('.nav-btn').classList.add('active');
            }

            // Hide all views, show targeted
            const targetViewId = target.dataset.view;
            views.forEach(v => v.classList.add('hidden'));
            views.forEach(v => v.classList.remove('active'));
            
            document.getElementById(targetViewId).classList.remove('hidden');
            document.getElementById(targetViewId).classList.add('active');
            
            // Re-render specifics if needed. Normally loadAdminData is fresh, but we can do it to sync UI
            refreshAdminUI();
        });
    });

    let memoryProducts = [];
    let memoryCategories = [];

    async function loadAdminData() {
        memoryProducts = await DB.getProducts();
        memoryCategories = await DB.getCategories();
        refreshAdminUI();
    }

    function refreshAdminUI() {
        populateCategorySelects();
        populateProductSelects();
        renderRemoveCategoryList();
        renderRemoveProductList();
    }

    // --- POPULATE UTILS ---
    function populateCategorySelects() {
        const addPTags = document.getElementById('add-p-tags');
        const editPTags = document.getElementById('edit-p-tags');
        const editCSelect = document.getElementById('select-edit-category');

        [addPTags, editPTags, editCSelect].forEach(select => {
            if(!select) return;
            // Save selection before resetting
            const selected = Array.from(select.selectedOptions).map(o => o.value);
            
            select.innerHTML = select.id === 'select-edit-category' ? '<option value="">Select Category...</option>' : '';
            memoryCategories.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.textContent = c.name;
                if(selected.includes(c.id)) opt.selected = true;
                select.appendChild(opt);
            });
        });
    }

    function populateProductSelects() {
        const addCProducts = document.getElementById('add-c-products');
        const editPSelect = document.getElementById('select-edit-product');

        [addCProducts, editPSelect].forEach(select => {
            if(!select) return;
            const selected = Array.from(select.selectedOptions).map(o => o.value);
            
            select.innerHTML = select.id === 'select-edit-product' ? '<option value="">Select Product...</option>' : '';
            memoryProducts.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.id;
                opt.textContent = p.title;
                if(selected.includes(p.id.toString())) opt.selected = true;
                select.appendChild(opt);
            });
        });
    }

    // --- ADD LOGIC ---
    document.getElementById('add-category-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('add-c-name');
        const name = nameInput.value.trim();
        const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
        
        if (memoryCategories.find(c => c.id === id)) {
            alert('A category with this name already exists.');
            return;
        }

        memoryCategories.push({ id, name });
        await DB.setCategories(memoryCategories);

        // Link products if selected
        const selectedProducts = Array.from(document.getElementById('add-c-products').selectedOptions).map(o => parseInt(o.value));
        if (selectedProducts.length > 0) {
            let productsChanged = false;
            memoryProducts.forEach(p => {
                if (selectedProducts.includes(p.id)) {
                    if(!p.categories) p.categories = [];
                    if(!p.categories.includes(id)) {
                        p.categories.push(id);
                        // Also migrate old 'category' field if present
                        if(p.category && !p.categories.includes(p.category)) p.categories.push(p.category);
                        productsChanged = true;
                    }
                }
            });
            if(productsChanged) await DB.setProducts(memoryProducts);
        }

        alert(`Category '${name}' created!`);
        e.target.reset();
        refreshAdminUI();
    });

    document.getElementById('add-product-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const title = document.getElementById('add-p-title').value.trim();
        const price = parseFloat(document.getElementById('add-p-price').value);
        const description = document.getElementById('add-p-desc').value.trim();
        const image = document.getElementById('add-p-image').value.trim();
        
        // Multi-images
        const mediaRaw = document.getElementById('add-p-media').value;
        const media = mediaRaw ? mediaRaw.split(',').map(s => s.trim()).filter(s => s) : [];

        // Multi-categories
        const categories = Array.from(document.getElementById('add-p-tags').selectedOptions).map(o => o.value);

        const newId = memoryProducts.length > 0 ? Math.max(...memoryProducts.map(p => p.id)) + 1 : 1;
        
        // Create product schema
        const productData = { 
            id: newId, 
            title, 
            price, 
            description,
            image, 
            media,
            categories,
            category: categories.length > 0 ? categories[0] : '' // legacy fallback
        };

        memoryProducts.push(productData);
        await DB.setProducts(memoryProducts);
        
        alert(`Product '${title}' created!`);
        e.target.reset();
        refreshAdminUI();
    });

    // --- EDIT LOGIC ---
    const editCSelect = document.getElementById('select-edit-category');
    const editCForm = document.getElementById('edit-category-form');
    
    editCSelect.addEventListener('change', (e) => {
        const id = e.target.value;
        if (!id) {
            editCForm.classList.add('hidden');
            return;
        }
        const cat = memoryCategories.find(c => c.id === id);
        if (cat) {
            document.getElementById('edit-c-id').value = cat.id;
            document.getElementById('edit-c-name').value = cat.name;
            editCForm.classList.remove('hidden');
        }
    });

    editCForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const oldId = document.getElementById('edit-c-id').value;
        const newName = document.getElementById('edit-c-name').value.trim();
        const newId = newName.toLowerCase().replace(/[^a-z0-9]/g, '-');

        const index = memoryCategories.findIndex(c => c.id === oldId);
        if (index > -1) {
            memoryCategories[index] = { id: newId, name: newName };
            await DB.setCategories(memoryCategories);
            
            // Update products that reference this category
            let pChanged = false;
            memoryProducts.forEach(p => {
                if(p.categories && p.categories.includes(oldId)) {
                    p.categories = p.categories.map(c => c === oldId ? newId : c);
                    pChanged = true;
                }
                if(p.category === oldId) {
                    p.category = newId;
                    pChanged = true;
                }
            });
            if(pChanged) await DB.setProducts(memoryProducts);

            alert('Category updated!');
            editCForm.classList.add('hidden');
            refreshAdminUI();
        }
    });

    const editPSelect = document.getElementById('select-edit-product');
    const editPForm = document.getElementById('edit-product-form');

    editPSelect.addEventListener('change', (e) => {
        const id = parseInt(e.target.value);
        if (!id) {
            editPForm.classList.add('hidden');
            return;
        }
        const p = memoryProducts.find(product => product.id === id);
        if (p) {
            document.getElementById('edit-p-id').value = p.id;
            document.getElementById('edit-p-title').value = p.title;
            document.getElementById('edit-p-price').value = p.price;
            document.getElementById('edit-p-desc').value = p.description || '';
            document.getElementById('edit-p-image').value = p.image;
            document.getElementById('edit-p-media').value = p.media ? p.media.join(', ') : '';
            
            const tagsSelect = document.getElementById('edit-p-tags');
            Array.from(tagsSelect.options).forEach(opt => {
                opt.selected = (p.categories && p.categories.includes(opt.value)) || (p.category === opt.value);
            });

            editPForm.classList.remove('hidden');
        }
    });

    editPForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = parseInt(document.getElementById('edit-p-id').value);
        const title = document.getElementById('edit-p-title').value.trim();
        const price = parseFloat(document.getElementById('edit-p-price').value);
        const description = document.getElementById('edit-p-desc').value.trim();
        const image = document.getElementById('edit-p-image').value.trim();
        const mediaRaw = document.getElementById('edit-p-media').value;
        const media = mediaRaw ? mediaRaw.split(',').map(s => s.trim()).filter(s => s) : [];
        const categories = Array.from(document.getElementById('edit-p-tags').selectedOptions).map(o => o.value);

        const index = memoryProducts.findIndex(p => p.id === id);
        if (index > -1) {
            memoryProducts[index] = { 
                ...memoryProducts[index], 
                title, price, description, image, media, categories, 
                category: categories.length > 0 ? categories[0] : '' 
            };
            await DB.setProducts(memoryProducts);
            alert('Product updated!');
            editPForm.classList.add('hidden');
            refreshAdminUI();
        }
    });

    // --- REMOVE LOGIC ---
    function renderRemoveCategoryList() {
        const listContainer = document.getElementById('remove-category-list');
        listContainer.innerHTML = '';
        memoryCategories.forEach(c => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; display: flex; align-items: center; justify-content: space-between;">
                    <span><b>${c.name}</b> <small style="opacity:0.5">(${c.id})</small></span>
                    <button class="delete-cat-btn cta-btn small" data-id="${c.id}" style="background:var(--primary-color);">Delete</button>
                </div>
            `;
            listContainer.appendChild(li);
        });

        document.querySelectorAll('.delete-cat-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.dataset.id;
                if(confirm(`Are you sure you want to delete category '${id}'? Products will remain but lose this tag.`)) {
                    memoryCategories = memoryCategories.filter(c => c.id !== id);
                    await DB.setCategories(memoryCategories);
                    refreshAdminUI();
                }
            });
        });
    }

    function renderRemoveProductList() {
        const tbody = document.getElementById('remove-product-list');
        tbody.innerHTML = '';
        memoryProducts.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><img src="${p.image}" alt="${p.title}" class="admin-thumbnail"></td>
                <td>
                    <b>${p.title}</b><br>
                    <small style="opacity:0.6">${p.categories ? p.categories.join(', ') : p.category}</small>
                </td>
                <td class="admin-actions-cell">
                    <button class="delete-prod-btn cta-btn small" data-id="${p.id}" style="background:var(--primary-color);"><i class="fa-solid fa-trash"></i> Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        document.querySelectorAll('.delete-prod-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                // Must handle icons inside button being clicked
                const id = parseInt(e.target.closest('.delete-prod-btn').dataset.id);
                if(confirm('Are you sure you want to delete this product?')) {
                    memoryProducts = memoryProducts.filter(p => p.id !== id);
                    await DB.setProducts(memoryProducts);
                    refreshAdminUI();
                }
            });
        });
    }

    // Export so login button can call it
    window.loadAdminDataForDashboard = loadAdminData;
});
