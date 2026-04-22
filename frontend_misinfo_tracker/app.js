const API_BASE_URL = 'http://127.0.0.1:8000/api/network';
let network = null;

const btnLoadGraph = document.getElementById('btn-load-graph');
const canvasContainer = document.getElementById('network-canvas');
const statNodes = document.getElementById('stat-nodes');
const statEdges = document.getElementById('stat-edges');
const statTime = document.getElementById('stat-time');
const depthSlider = document.getElementById('depth-slider');
const depthValueDisplay = document.getElementById('depth-value');
const inputPostId = document.getElementById('post-id-input');
const topSpreadersList = document.getElementById('top-spreaders-list');

depthSlider.addEventListener('input', (e) => {
    depthValueDisplay.innerText = `F${e.target.value}`;
});

async function loadLeaderboard() {
    try {
        const response = await fetch(`${API_BASE_URL}/top-spreaders`);
        const result = await response.json();
        
        topSpreadersList.innerHTML = '';
        
        result.data.forEach((item, index) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="ranking-info">
                    <span class="ranking-account">#${index + 1} ${item.account}</span>
                    <span class="ranking-post">ID: ${item.post_id}</span>
                </div>
                <span class="badge-danger">${item.infected_nodes} nhánh</span>
            `;
            
            li.addEventListener('click', () => {
                inputPostId.value = item.post_id;
                btnLoadGraph.click();
            });
            
            topSpreadersList.appendChild(li);
        });
    } catch (error) {
        topSpreadersList.innerHTML = '<li>Lỗi tải dữ liệu</li>';
    }
}

btnLoadGraph.addEventListener('click', async () => {
    btnLoadGraph.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang truy vấn...';
    btnLoadGraph.disabled = true;
    canvasContainer.innerHTML = '<div class="empty-state"><i class="fa-solid fa-satellite-dish fa-beat"></i><p>Đang quét mạng lưới từ Neo4j Aura...</p></div>';

    try {
        const depthLimit = depthSlider.value;
        const rootPostId = inputPostId.value.trim();
        
        let targetUrl = `${API_BASE_URL}/trace?depth_limit=${depthLimit}`;
        if (rootPostId) {
            targetUrl += `&root_post_id=${rootPostId}`;
        }

        const response = await fetch(targetUrl);
        if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
        const data = await response.json();

        if (!data.nodes || data.nodes.length === 0) {
            throw new Error("Không tìm thấy dữ liệu mạng lưới cho ID này.");
        }

        statNodes.innerText = data.nodes.length;
        statEdges.innerText = data.edges.length;
        statTime.innerText = `${data.metadata.execution_time_ms || 0} ms`;

        const visNodes = new vis.DataSet(data.nodes);
        const visEdges = new vis.DataSet(data.edges);
        const graphData = { nodes: visNodes, edges: visEdges };

        const options = {
            groups: {
                Root: {
                    color: { background: '#ef4444', border: '#b91c1c' },
                    size: 25,
                    font: { color: '#ffffff', size: 14, bold: true }
                },
                Post: {
                    color: { background: '#3b82f6', border: '#2563eb' },
                    size: 15
                }
            },
            edges: {
                width: 2,
                color: { color: '#cbd5e1', highlight: '#f87171' },
                arrows: { to: { enabled: true, scaleFactor: 0.6, type: 'arrow' } },
                smooth: { type: 'continuous', roundness: 0.5 }
            },
            physics: {
                barnesHut: { gravitationalConstant: -3000, centralGravity: 0.3, springLength: 100 },
                stabilization: { iterations: 200, fit: true }
            },
            interaction: { hover: true, navigationButtons: true }
        };

        canvasContainer.innerHTML = ''; 
        if (network !== null) network.destroy();
        network = new vis.Network(canvasContainer, graphData, options);

    } catch (error) {
        canvasContainer.innerHTML = `
            <div class="empty-state" style="color: #ef4444;">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <p><strong>Truy xuất thất bại!</strong><br>${error.message}</p>
            </div>`;
    } finally {
        btnLoadGraph.innerHTML = '<i class="fa-solid fa-magnifying-glass-chart"></i> Phân tích Lan truyền';
        btnLoadGraph.disabled = false;
    }
});

document.addEventListener('DOMContentLoaded', loadLeaderboard);