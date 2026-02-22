// github-api.js - REPLACES firebase-config.js for the Admin logic

class GitHubCMS {
    constructor() {
        this.cache = {};
    }

    getCredentials() {
        const owner = sessionStorage.getItem('gh_owner');
        const repo = sessionStorage.getItem('gh_repo');
        const pat = sessionStorage.getItem('gh_pat');
        if (!owner || !repo || !pat) throw new Error('Missing GitHub credentials');
        return { owner, repo, pat };
    }

    async fetchFile(path) {
        const { owner, repo, pat } = this.getCredentials();

        const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
        
        const res = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${pat}`,
                'Accept': 'application/vnd.github.v3+json'
            },
            // Add cache busting for immediate admin reads after write
            cache: 'no-store' 
        });

        if (res.status === 404) {
            return { data: [], sha: null };
        }

        if (!res.ok) {
            throw new Error(`GitHub API Error: ${res.statusText}`);
        }

        const json = await res.json();
        // Decode base64
        const content = decodeURIComponent(escape(atob(json.content)));
        return { data: JSON.parse(content), sha: json.sha };
    }

    async updateFile(path, contentObj) {
        const { owner, repo, pat } = this.getCredentials();
        
        const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
        
        // 1. We must get the latest SHA first to update a file
        let currentSha = null;
        try {
            const current = await this.fetchFile(path);
            currentSha = current.sha;
        } catch (e) {
            // File might not exist yet, which is fine
        }

        const message = `Admin Update: Modified ${path}`;
        
        // Encode payload as Base64 (supporting unicode)
        const contentStr = JSON.stringify(contentObj, null, 4);
        const encodedContent = btoa(unescape(encodeURIComponent(contentStr)));

        const payload = {
            message,
            content: encodedContent,
            branch: 'main'
        };

        if (currentSha) {
            payload.sha = currentSha;
        }

        const res = await fetch(url, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${pat}`,
                'Accept': 'application/vnd.github.v3+json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            throw new Error(`Failed to commit to GitHub: ${res.statusText}`);
        }

        return true;
    }

    async getProducts() {
        try {
            const res = await this.fetchFile('shop/products.json');
            return res.data;
        } catch (e) {
            console.error(e);
            return [];
        }
    }

    async setProducts(products) {
        return this.updateFile('shop/products.json', products);
    }

    async getCategories() {
        try {
            const res = await this.fetchFile('shop/categories.json');
            return res.data;
        } catch (e) {
            console.error(e);
            return [];
        }
    }

    async setCategories(categories) {
        return this.updateFile('shop/categories.json', categories);
    }
}

// Instantiate the global DB object matching the old Firebase wrapper
const DB = new GitHubCMS();
