const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#05050A',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1000 },
            debug: false
        }
    },
    scene: [
        class BootScene extends Phaser.Scene {
            constructor() { super({ key: 'BootScene' }); }
            preload() {
                // Generate Textures programmatically to avoid external assets
                const g = this.add.graphics();
                
                // Player Texture (Cyan Neon Block)
                g.fillStyle(0x00ffff, 1);
                g.fillRect(0, 0, 32, 32);
                g.lineStyle(2, 0xffffff, 1);
                g.strokeRect(1, 1, 30, 30);
                g.generateTexture('player', 32, 32);
                g.clear();

                // Ground/Platform Texture (Pink Neon)
                g.fillStyle(0xff00ff, 0.8);
                g.fillRect(0, 0, 400, 32);
                g.lineStyle(2, 0xffaaff, 1);
                g.strokeRect(0, 0, 400, 32);
                g.generateTexture('platform', 400, 32);
                g.clear();

                // Small Platform
                g.fillStyle(0xff00ff, 0.8);
                g.fillRect(0, 0, 150, 32);
                g.lineStyle(2, 0xffaaff, 1);
                g.strokeRect(0, 0, 150, 32);
                g.generateTexture('platform_small', 150, 32);
                g.clear();

                // Golden Coin with Price
                const coinSize = 40;
                const rText = this.add.text(0, 0, '10', { fontSize: '20px', fill: '#8B6508', fontStyle: 'bold' });
                const cg = this.add.graphics();
                
                // Main gold body
                cg.fillStyle(0xFFD700, 1);
                cg.fillCircle(coinSize/2, coinSize/2, coinSize/2);
                
                // Darker gold outline
                cg.lineStyle(3, 0xB8860B, 1);
                cg.strokeCircle(coinSize/2, coinSize/2, coinSize/2 - 1.5);
                
                // Bright yellow inner shine
                cg.fillStyle(0xFFF000, 1);
                cg.fillCircle(coinSize/2 - 3, coinSize/2 - 3, coinSize/2 - 8);
                
                // White glossy highlight
                cg.fillStyle(0xFFFFFF, 0.7);
                cg.fillEllipse(coinSize/2 - 6, coinSize/2 - 8, 12, 6);
                
                // Combine into a texture
                const rt = this.make.renderTexture({ width: coinSize, height: coinSize }, false);
                rt.draw(cg, 0, 0);
                rt.draw(rText, coinSize/2 - rText.width/2, coinSize/2 - rText.height/2 + 2);
                rt.saveTexture('coin');
                
                cg.destroy();
                rText.destroy();
                rt.destroy();

                // Enemy Texture (Red block)
                g.fillStyle(0xff0033, 1);
                g.fillRect(0, 0, 32, 32);
                // Angry eyes
                g.fillStyle(0xffffff, 1);
                g.fillRect(6, 6, 8, 4);
                g.fillRect(18, 6, 8, 4);
                g.generateTexture('enemy', 32, 32);
                g.clear();

                // Particle
                g.fillStyle(0x00ffff, 1);
                g.fillCircle(4, 4, 4);
                g.generateTexture('particle', 8, 8);
                g.clear();

                // Goal (Green Flag area)
                g.fillStyle(0x00ff00, 0.5);
                g.fillRect(0, 0, 64, 200);
                g.lineStyle(2, 0x00ff00, 1);
                g.strokeRect(0, 0, 64, 200);
                g.generateTexture('goal', 64, 200);
                g.clear();
            }
            create() {
                this.scene.start('MainMenu');
            }
        },
        class MainMenu extends Phaser.Scene {
            constructor() { super({ key: 'MainMenu' }); }
            create() {
                const title = this.add.text(400, 200, 'CYBER DASH', { 
                    fontSize: '64px', fill: '#00ffff', fontStyle: 'bold' 
                }).setOrigin(0.5);
                title.setShadow(0, 0, '#00ffff', 20, true, true);

                const subtitle = this.add.text(400, 300, 'Click or Press Space to Start', { 
                    fontSize: '24px', fill: '#ffffff' 
                }).setOrigin(0.5);

                this.input.on('pointerdown', () => this.scene.start('MainGame'));
                this.input.keyboard.once('keydown-SPACE', () => this.scene.start('MainGame'));
            }
        },
        class MainGame extends Phaser.Scene {
            constructor() { super({ key: 'MainGame' }); }
            
            create() {
                this.score = 0;
                
                // Background elements (Parallax feel)
                for(let i=0; i<50; i++) {
                    const x = Phaser.Math.Between(0, 5000);
                    const y = Phaser.Math.Between(0, 600);
                    const size = Phaser.Math.Between(1, 3);
                    this.add.rectangle(x, y, size, size, 0xffffff, 0.3).setScrollFactor(0.2);
                }

                // Platforms
                this.platforms = this.physics.add.staticGroup();
                
                // Level Generation
                this.createLevel();

                // Player
                this.player = this.physics.add.sprite(100, 400, 'player');
                this.player.setBounce(0.1);
                this.player.setCollideWorldBounds(false);

                // Enemies
                this.enemies = this.physics.add.group();
                this.createEnemies();

                // Goal
                this.goal = this.physics.add.staticSprite(4900, 350, 'goal');

                // Camera
                this.cameras.main.setBounds(0, 0, 5000, 600);
                this.physics.world.setBounds(0, 0, 5000, 1000); // Allow falling below screen
                this.cameras.main.startFollow(this.player, true, 0.05, 0.05, -200, 0);

                // Collisions
                this.physics.add.collider(this.player, this.platforms);
                this.physics.add.collider(this.enemies, this.platforms);
                
                // Overlaps
                this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);
                this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, null, this);
                this.physics.add.overlap(this.player, this.goal, this.reachGoal, null, this);

                // Input
                this.cursors = this.input.keyboard.createCursorKeys();
                this.wasd = this.input.keyboard.addKeys({
                    up: Phaser.Input.Keyboard.KeyCodes.W,
                    left: Phaser.Input.Keyboard.KeyCodes.A,
                    right: Phaser.Input.Keyboard.KeyCodes.D
                });

                // UI
                this.scoreText = this.add.text(16, 16, 'SCORE: 0', { 
                    fontSize: '32px', fill: '#00ffff', fontStyle: 'bold' 
                }).setScrollFactor(0);
                this.scoreText.setShadow(0, 0, '#00ffff', 10, true, true);

            }

            createLevel() {
                // Ground segments
                let xPos = 200;
                this.platforms.create(xPos, 550, 'platform').setScale(2, 1).refreshBody();
                
                this.coins = this.physics.add.staticGroup();

                const levelData = [
                    { type: 'gap', width: 100 },
                    { type: 'plat', y: 550 },
                    { type: 'plat', y: 450, small: true },
                    { type: 'plat', y: 350, small: true, coin: true },
                    { type: 'gap', width: 200 },
                    { type: 'plat', y: 550, coin: true },
                    { type: 'plat', y: 550 },
                    { type: 'plat', y: 400, small: true },
                    { type: 'gap', width: 150 },
                    { type: 'plat', y: 500, coin: true },
                    { type: 'gap', width: 100 },
                    { type: 'plat', y: 350, small: true },
                    { type: 'plat', y: 200, small: true, coin: true },
                    { type: 'gap', width: 150 },
                    { type: 'plat', y: 550 },
                    { type: 'plat', y: 550 },
                    { type: 'gap', width: 250 },
                    { type: 'plat', y: 450, small: true, coin: true },
                    { type: 'gap', width: 200 },
                    { type: 'plat', y: 550 },
                    { type: 'plat', y: 550 },
                    { type: 'plat', y: 550 }
                ];

                levelData.forEach(item => {
                    if (item.type === 'gap') {
                        xPos += item.width + 200;
                    } else if (item.type === 'plat') {
                        xPos += 200;
                        const key = item.small ? 'platform_small' : 'platform';
                        this.platforms.create(xPos, item.y, key);
                        
                        if (item.coin) {
                            this.coins.create(xPos, item.y - 40, 'coin');
                            this.coins.create(xPos + 30, item.y - 40, 'coin');
                            this.coins.create(xPos - 30, item.y - 40, 'coin');
                        }
                    }
                });
            }

            createEnemies() {
                const enemyPositions = [
                    { x: 1400, y: 400 },
                    { x: 2600, y: 400 },
                    { x: 3800, y: 400 }
                ];

                enemyPositions.forEach(pos => {
                    const enemy = this.enemies.create(pos.x, pos.y, 'enemy');
                    enemy.setBounce(0);
                    enemy.setCollideWorldBounds(false);
                    // Add simple patrol logic
                    enemy.setVelocityX(100);
                    this.time.addEvent({
                        delay: 2000,
                        callback: () => {
                            if(enemy && enemy.active) {
                                enemy.setVelocityX(enemy.body.velocity.x * -1);
                            }
                        },
                        loop: true
                    });
                });
            }

            update() {
                if (this.player.y > 700) {
                    this.gameOver();
                }

                const speed = 300;
                const jumpForce = -600;

                // Horizontal movement
                if (this.cursors.left.isDown || this.wasd.left.isDown) {
                    this.player.setVelocityX(-speed);
                } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
                    this.player.setVelocityX(speed);
                } else {
                    this.player.setVelocityX(0);
                }

                // Jumping
                const isGrounded = this.player.body.touching.down;
                if ((this.cursors.up.isDown || this.wasd.up.isDown || this.cursors.space.isDown) && isGrounded) {
                    this.player.setVelocityY(jumpForce);
                }
            }

            collectCoin(player, coin) {
                coin.disableBody(true, true);
                this.score += 10;
                this.scoreText.setText('SCORE: ' + this.score);
            }

            hitEnemy(player, enemy) {
                // If player is falling from above, kill enemy
                if (player.body.velocity.y > 0 && player.y < enemy.y - 10) {
                    enemy.disableBody(true, true);
                    player.setVelocityY(-400); // Bounce
                    this.score += 50;
                    this.scoreText.setText('SCORE: ' + this.score);
                } else {
                    // Otherwise die
                    this.gameOver();
                }
            }

            reachGoal(player, goal) {
                this.physics.pause();
                this.player.setTint(0x00ff00);
                
                // Dark overlay
                this.add.rectangle(400, 300, 800, 600, 0x000000, 0.8).setScrollFactor(0);
                
                this.add.text(400, 300, 'LEVEL CLEARED!', {
                    fontSize: '64px', fill: '#00ff00', fontStyle: 'bold'
                }).setOrigin(0.5).setScrollFactor(0).setShadow(0,0,'#00ff00', 20, true, true);
                
                this.time.delayedCall(3000, () => {
                    this.scene.start('MainMenu');
                });
            }

            gameOver() {
                this.physics.pause();
                this.player.setTint(0xff0000);
                
                // Dark overlay
                this.add.rectangle(400, 300, 800, 600, 0x000000, 0.8).setScrollFactor(0);
                
                const deathText = this.add.text(400, 250, 'GAME OVER', { 
                    fontSize: '72px', fill: '#ff0033', fontStyle: 'bold' 
                }).setOrigin(0.5).setScrollFactor(0);
                deathText.setShadow(0, 0, '#ff0033', 25, true, true);

                const restartText = this.add.text(400, 350, 'Press SPACE to Restart', { 
                    fontSize: '28px', fill: '#ffffff' 
                }).setOrigin(0.5).setScrollFactor(0);

                this.input.keyboard.once('keydown-SPACE', () => {
                    this.scene.restart();
                });
                
                // Allow mouse click to restart as well
                this.time.delayedCall(500, () => {
                    this.input.once('pointerdown', () => {
                        this.scene.restart();
                    });
                });
            }
        }
    ]
};

const game = new Phaser.Game(config);
