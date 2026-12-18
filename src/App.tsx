/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const gameUrl = `${import.meta.env.BASE_URL}ghost-bridge/index.html`;

export default function App() {
  return (
    <iframe
      className="game-frame"
      src={gameUrl}
      title="明灯传·极乐之梦｜鬼桥环景试玩"
      loading="eager"
      allow="autoplay; fullscreen"
      allowFullScreen
    />
  );
}
