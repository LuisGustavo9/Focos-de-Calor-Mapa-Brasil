// Cria o mapa centralizado no Brasil
const mapa = L.map("mapa").setView([-14.2350, -51.9253], 4);

// Adiciona o mapa base do OpenStreetMap
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap"
}).addTo(mapa);

// Grupo onde ficará o polígono desenhado pelo usuário
const desenhos = new L.FeatureGroup();
mapa.addLayer(desenhos);

// Grupo onde ficarão todos os pontos de foco
const camadaFocos = new L.FeatureGroup();
mapa.addLayer(camadaFocos);

// Aqui vamos guardar os marcadores pelo ID
const marcadoresFocos = {};

// Estilo padrão dos focos
const estiloPadrao = {
    radius: 4,
    color: "orange",
    fillColor: "orange",
    fillOpacity: 0.7
};

// Estilo dos focos dentro do polígono
const estiloSelecionado = {
    radius: 5,
    color: "red",
    fillColor: "red",
    fillOpacity: 1
};

// Ferramenta de desenho
const controleDesenho = new L.Control.Draw({
    edit: {
        featureGroup: desenhos
    },
    draw: {
        polygon: true,
        rectangle: true,
        circle: false,
        marker: false,
        polyline: false,
        circlemarker: false
    }
});

mapa.addControl(controleDesenho);


// Carrega todos os focos quando o mapa abre
fetch("/focos")
    .then(function (resposta) {
        return resposta.json();
    })
    .then(function (dados) {
        dados.focos.forEach(function (foco) {
            const marcador = L.circleMarker(
                [foco.latitude, foco.longitude],
                estiloPadrao
            );

            marcador.addTo(camadaFocos);

            // Guarda o marcador usando o ID do foco
            marcadoresFocos[foco.id] = marcador;
        });
    })
    .catch(function (erro) {
        console.error("Erro ao carregar focos:", erro);
    });


// Evento disparado quando o usuário termina de desenhar
mapa.on(L.Draw.Event.CREATED, function (evento) {
    desenhos.clearLayers();

    const camada = evento.layer;
    desenhos.addLayer(camada);

    // Antes de pintar os novos selecionados,
    // todos os pontos voltam para a cor padrão
    Object.values(marcadoresFocos).forEach(function (marcador) {
        marcador.setStyle(estiloPadrao);
    });

    const coordenadas = camada.getLatLngs()[0].map(function (ponto) {
        return [ponto.lat, ponto.lng];
    });

    fetch("/contar-focos", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            coordenadas: coordenadas
        })
    })
    .then(function (resposta) {
        return resposta.json();
    })
    .then(function (dados) {
        document.getElementById("resultado").innerText =
            "Quantidade de focos dentro da área selecionada: " + dados.quantidade;

        dados.ids.forEach(function (id) {
            const marcador = marcadoresFocos[id];

            if (marcador) {
                marcador.setStyle(estiloSelecionado);
            }
        });
    })
    .catch(function (erro) {
        console.error("Erro:", erro);

        document.getElementById("resultado").innerText =
            "Erro ao processar a área selecionada.";
    });
});