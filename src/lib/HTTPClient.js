class HTTPClient {
    constructor() {
        this.baseUrl = process.env.API_ENDPOINT || 'https://localhost:3008'
    }

    async get(url) {
        const response = await fetch(url)
        return response.json()
    }
}