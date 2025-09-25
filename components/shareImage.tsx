import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";

export default async function onShare() {
    try {
        if (!(await Sharing.isAvailableAsync())) {
            throw new Error("Sharing não está disponível neste dispositivo.");
        }

        // resolve o asset embutido e garante que ele exista localmente
        const asset = Asset.fromModule(require("../assets/images/teste.jpg"));
        await asset.downloadAsync(); // preenche asset.localUri

        const uri = asset.localUri ?? asset.uri; // caminho file:// local

        // opcional: copiar para um nome fixo
        // const dest = (FileSystem.cacheDirectory ?? FileSystem.documentDirectory) + "teste.jpg";
        // await FileSystem.copyAsync({ from: uri, to: dest });

        await Sharing.shareAsync(uri, { mimeType: "image/jpeg" });
        console.log("enviado com sucesso!");
    } catch (error) {
        console.error("Erro ao compartilhar:", error);
    }
}
