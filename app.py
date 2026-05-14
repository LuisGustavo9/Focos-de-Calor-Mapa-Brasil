from flask import Flask, render_template, request, jsonify
import pandas as pd
import geopandas as gpd
from shapely.geometry import Point, Polygon

app = Flask(__name__)


def carregar_focos():
    df = pd.read_csv("data/focos_mensal_br_202603.csv")

    print(df.head())
    print(df.columns)

    df["id"] = df.index

    pontos = []

    for _, linha in df.iterrows():
        ponto = Point(linha["lon"], linha["lat"])
        pontos.append(ponto)

    gdf = gpd.GeoDataFrame(df, geometry=pontos, crs="EPSG:4326")

    return gdf


gdf_focos = carregar_focos()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/focos", methods=["GET"])
def listar_focos():
    lista_focos = []

    for _, linha in gdf_focos.iterrows():
        lista_focos.append({
            "id": int(linha["id"]),
            "latitude": float(linha["lat"]),
            "longitude": float(linha["lon"])
        })

    return jsonify({
        "focos": lista_focos
    })


@app.route("/contar-focos", methods=["POST"])
def contar_focos():
    dados = request.get_json()

    coordenadas = dados.get("coordenadas")

    if not coordenadas:
        return jsonify({"erro": "Nenhum polígono foi enviado"}), 400

    pontos_poligono = [(lng, lat) for lat, lng in coordenadas]

    poligono = Polygon(pontos_poligono)

    focos_dentro = gdf_focos[gdf_focos.geometry.within(poligono)]

    ids_dentro = []

    for _, linha in focos_dentro.iterrows():
        ids_dentro.append(int(linha["id"]))

    return jsonify({
        "quantidade": len(focos_dentro),
        "ids": ids_dentro
    })


if __name__ == "__main__":
    app.run(debug=True)