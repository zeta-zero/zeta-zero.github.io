<script src="./gamectrl.js">
</script>

<template>
    <div id="back-body">

        <div id="content">
            <div class="game2048-top-bar">
                <router-link to="/relax" class="btn-3d btn-3d-mint back-beach-link">
                    <span class="back-arrow">←</span>
                    <span>返回休憩沙滩</span>
                </router-link>
            </div>

            <div class="heading">
                <h1 class="title">2048</h1>
                <div class="scores-container">
                    <div id="score-content">
                        <div id="score-title">SCORE</div>
                        <div class="score-container">{{ CurScoreVal }}</div>
                    </div>
                    <div id="score-content">
                        <div id="score-title">BEST</div>
                        <div class="best-container">{{ BestScoreVal }}</div>
                    </div>
                </div>
            </div>

            <div class="above-game">
                <p class="game-intro">合并方块成为 <strong>2048!</strong></p>
                <button type="button" class="btn btn-user-restart" id="btn-restart" @click="restart">来一把！</button>
            </div>

            <div class="game-container" @touchstart="touchstartevent" @touchend="touchendevent">
                <div class="game-info" ref="GameInfo">
                    <div id="gameover-info">Game Over!</div>
                    <div class="lower">
                        <a class="btn btn-user-retry" id="btn-retry" @click="retry">Try again</a>
                    </div>
                </div>
                <div class="grid-container">
                    <div class="grid-row" v-for="item in 4">
                        <div class="grid-cell" v-for="item in 4" ref="GCells"></div>
                    </div>
                </div>

                <div class="tile-container" ref="TileContainer">
                </div>
            </div>
        </div>
    </div>
</template>

<style>
@import './game_2048.css';
.game2048-top-bar {
    margin-bottom: 18px;
    display: flex;
    align-items: center;
}

.back-beach-link {
    text-decoration: none;
    font-size: 0.88rem;
    padding: 8px 16px;
    border-radius: 12px 16px 12px 14px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #ffffff !important;
}

.back-beach-link,
.back-beach-link:visited,
.back-beach-link:hover,
.back-beach-link:active,
.back-beach-link * {
    color: #ffffff !important;
}

.back-beach-link .back-arrow {
    font-weight: 800;
    transition: transform 0.2s ease;
}

.back-beach-link:hover .back-arrow {
    transform: translateX(-3px);
}
</style>



