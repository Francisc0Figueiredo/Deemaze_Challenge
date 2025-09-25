import React, { useEffect, useState } from 'react';
import { StyleSheet, Image, View, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fontisto } from '@expo/vector-icons';
import { CameraCapturedPicture } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const PhotoPreview = ({
                          photo,
                          handleRetakePhoto,
                      }: {
    photo: CameraCapturedPicture;
    handleRetakePhoto: () => void;
}) => {
    const [savedPath, setSavedPath] = useState<string | null>(null);
    const [isBusy, setIsBusy] = useState(false);

    // Guarda uma cópia persistente em documentDirectory/assets/...
    useEffect(() => {
        const savePhoto = async () => {
            try {
                if (!photo?.uri) return;

                const assetsDir = FileSystem.documentDirectory + 'assets/';
                const dirInfo = await FileSystem.getInfoAsync(assetsDir);
                if (!dirInfo.exists) {
                    await FileSystem.makeDirectoryAsync(assetsDir, { intermediates: true });
                }

                const fileNameFromUri = photo.uri.split('/').pop() || `photo_${Date.now()}.jpg`;
                const dest = assetsDir + fileNameFromUri;

                await FileSystem.copyAsync({ from: photo.uri, to: dest });
                setSavedPath(dest);
            } catch (e: any) {
                console.error(e);
                Alert.alert('Erro ao guardar foto', e?.message ?? 'Tenta novamente.');
            }
        };

        savePhoto();
    }, [photo]);

    // Apaga a foto atual (cópia + original) de forma idempotente
    const cleanupPhotoFiles = async () => {
        try {
            const toDelete = new Set<string>();
            if (savedPath) toDelete.add(savedPath);
            if (photo?.uri) toDelete.add(photo.uri);

            await Promise.all(
                [...toDelete].map(async (p) => {
                    try {
                        const info = await FileSystem.getInfoAsync(p);
                        if (info.exists) {
                            await FileSystem.deleteAsync(p, { idempotent: true });
                        }
                    } catch (err) {
                        // loga mas não bloqueia o resto
                        console.warn('Falha ao apagar:', p, err);
                    }
                })
            );

            setSavedPath(null);
        } catch (err) {
            console.error('Erro ao apagar ficheiros:', err);
        }
    };

    // Partilha e, no fim, apaga e volta a tirar
    const onSharePress = async () => {
        if (isBusy) return;
        setIsBusy(true);
        try {
            const path = savedPath ?? photo?.uri;
            if (!path) {
                Alert.alert('Sem ficheiro', 'Não foi possível localizar a foto.');
                return;
            }

            const available = await Sharing.isAvailableAsync();
            if (!available) {
                Alert.alert('Partilha indisponível', 'Este dispositivo não suporta partilha.');
                return;
            }

            await Sharing.shareAsync(path);
        } catch (error) {
            console.error('Erro ao compartilhar:', error);
        } finally {
            await cleanupPhotoFiles();
            setIsBusy(false);
            // regressa ao fluxo de captura
            handleRetakePhoto();
        }
    };

    const onRetakePress = async () => {
        if (isBusy) return;
        setIsBusy(true);
        try {
            await cleanupPhotoFiles();
        } finally {
            setIsBusy(false);
            handleRetakePhoto();
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.box}>
                <Image
                    style={styles.previewContainer}
                    source={{
                        // continuas a mostrar via base64; se preferires, podes trocar por savedPath ?? photo.uri
                        uri: 'data:image/jpg;base64,' + photo.base64,
                    }}
                />
            </View>

            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={[styles.button, isBusy && { opacity: 0.6 }]}
                    onPress={onSharePress}
                    accessibilityLabel="Partilhar"
                    disabled={isBusy}
                >
                    <Fontisto name="paper-plane" size={36} color="white" />
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.button, { marginLeft: 12 }, isBusy && { opacity: 0.6 }]}
                    onPress={onRetakePress}
                    accessibilityLabel="Repetir"
                    disabled={isBusy}
                >
                    <Fontisto name="trash" size={36} color="white" />
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'black',
        alignItems: 'center',
        justifyContent: 'center',
    },
    box: {
        borderRadius: 15,
        padding: 1,
        width: '95%',
        backgroundColor: 'darkgray',
        justifyContent: 'center',
        alignItems: 'center',
        height: '75%',
    },
    previewContainer: {
        width: '100%',
        height: '100%',
        borderRadius: 15,
    },
    buttonContainer: {
        marginTop: '4%',
        flexDirection: 'row',
        justifyContent: 'center',
        width: '100%',
    },
    button: {
        backgroundColor: 'gray',
        borderRadius: 15,
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default PhotoPreview;
