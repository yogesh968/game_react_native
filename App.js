import React, { useState, useEffect, useRef } from "react";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet, Dimensions, Text, TouchableWithoutFeedback } from "react-native";
import { Accelerometer } from "expo-sensors";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");
const PLAYER_WIDTH = 50;
const PLAYER_HEIGHT = 50;

const BULLET_WIDTH = 10;
const BULLET_HEIGHT = 20;

const BLOCK_WIDTH = 40;
const BLOCK_HEIGHT = 40;

export default function App() {
  const [playerX, setPlayerX] = useState((screenWidth - PLAYER_WIDTH) / 2);
  const [bullets, setBullets] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const bulletsRef = useRef([]);
  const blocksRef = useRef([]);
  const animRef = useRef(null);

  // accelerometer -> move player
  useEffect(() => {
    Accelerometer.setUpdateInterval(100);
    const sub = Accelerometer.addListener((data) => {
      setPlayerX((prevX) => {
        let newX = prevX + data.x * -20;
        return Math.max(0, Math.min(screenWidth - PLAYER_WIDTH, newX));
      });
    });
    return () => sub && sub.remove();
  }, []);

  // keep refs in sync
  useEffect(() => {
    bulletsRef.current = bullets;
  }, [bullets]);
  useEffect(() => {
    blocksRef.current = blocks;
  }, [blocks]);

  // spawn blocks periodically from top
  useEffect(() => {
    const spawnInterval = 1200; // ms
    const iv = setInterval(() => {
      const x = Math.random() * (screenWidth - BLOCK_WIDTH);
      const id = Date.now() + Math.random();
      const block = { id, x, y: -BLOCK_HEIGHT };
      setBlocks((prev) => {
        const next = [...prev, block];
        blocksRef.current = next;
        return next;
      });
    }, spawnInterval);
    return () => clearInterval(iv);
  }, []);


  useEffect(() => {
    const bulletSpeed = 3;
    const blockSpeed = 1;
    let mounted = true;

    const step = () => {
      if (!mounted) return;

      const nextBullets = bulletsRef.current.map((b) => ({ ...b, y: b.y - bulletSpeed }));
      const nextBlocks = blocksRef.current.map((bl) => ({ ...bl, y: bl.y + blockSpeed }));

      const removeBulletIds = new Set();
      const removeBlockIds = new Set();

      for (let bl of nextBlocks) {
        for (let bu of nextBullets) {
          const buLeft = bu.x;
          const buRight = bu.x + BULLET_WIDTH;
          const buTop = bu.y;
          const buBottom = bu.y + BULLET_HEIGHT;

          const blLeft = bl.x;
          const blRight = bl.x + BLOCK_WIDTH;
          const blTop = bl.y;
          const blBottom = bl.y + BLOCK_HEIGHT;

          if (
            buLeft < blRight &&
            buRight > blLeft &&
            buTop < blBottom &&
            buBottom > blTop
          ) {
            removeBulletIds.add(bu.id);
            removeBlockIds.add(bl.id);
          }
        }
      }

      const filteredBullets = nextBullets.filter(
        (b) => !removeBulletIds.has(b.id) && b.y + BULLET_HEIGHT > 0
      );
      const filteredBlocks = nextBlocks.filter(
        (bl) => !removeBlockIds.has(bl.id) && bl.y < screenHeight + BLOCK_HEIGHT
      );

      setBullets(filteredBullets);
      bulletsRef.current = filteredBullets;
      setBlocks(filteredBlocks);
      blocksRef.current = filteredBlocks;

      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);
    return () => {
      mounted = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const handleBullet = () => {
    const startX = playerX + (PLAYER_WIDTH - BULLET_WIDTH) / 2;
    const startY = screenHeight - PLAYER_HEIGHT - 20 - BULLET_HEIGHT;
    const id = Date.now() + Math.random();
    const bullet = { id, x: startX, y: startY };
    setBullets((prev) => {
      const next = [...prev, bullet];
      bulletsRef.current = next;
      return next;
    });
  };

  return (
    <TouchableWithoutFeedback onPress={handleBullet}>
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={[styles.player, { left: playerX }]} />
        {blocks.map((bl) => (
          <View key={bl.id} style={[styles.fallingBlock, { left: bl.x, top: bl.y }]} />
        ))}
        {bullets.map((b) => (
          <View key={b.id} style={[styles.bullet, { left: b.x, top: b.y }]} />
        ))}
        <Text style={styles.instruction}>Tilt your phone to move — tap to shoot</Text>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingBottom: 60,
  },
  player: {
    position: "absolute",
    bottom: 20,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    backgroundColor: "#FFF",
    borderWidth: 2,
    borderColor: "#000",
  },
  instruction: {
    position: "absolute",
    top: 70,
    color: "#fff",
    fontFamily: "Courier",
    fontSize: 14,
  },
  bullet: {
    position: "absolute",
    width: BULLET_WIDTH,
    height: BULLET_HEIGHT,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#000",
  },
  fallingBlock: {
    position: "absolute",
    width: BLOCK_WIDTH,
    height: BLOCK_HEIGHT,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "black",
  },
  gameOverText: {
    position: "absolute",
    top: screenHeight / 2 - 40,
    color: "#FFF",
    fontSize: 24,
    fontWeight: "bold",
    fontFamily: "Courier",
  },
});