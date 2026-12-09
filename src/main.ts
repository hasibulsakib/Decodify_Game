
import Phaser from 'phaser';

const PLAYER_SCALE = 0.45;
const PLAYER_VISUAL_BOTTOM = 61.5;
const PLAYER_BODY_HEIGHT = 90;
const PLAYER_BODY_WIDTH = 40;

const LEVEL_WORLD_WIDTH = 13000;
const SECTION_WIDTH = 700;
const TOTAL_DISTANCE = 12000;
const LEVEL_FINISH_X = 12000;
const ENVIRONMENT_DISTANCE = 3000;

const MAX_LIVES = 5;

type PowerUpType = 'shield' | 'speed' | 'life' | 'double';

class GameScene extends Phaser.Scene {
  level = 1;
  gameState: 'menu' | 'playing' | 'gameover' | 'complete' | 'paused' = 'menu';

  player!: Phaser.GameObjects.Container;
  playerPhysics!: Phaser.GameObjects.Rectangle;

  leftLegGroup!: Phaser.GameObjects.Container;
  rightLegGroup!: Phaser.GameObjects.Container;

  walkTweens: Phaser.Tweens.Tween[] = [];
  isWalking = false;
  facingRight = true;

  platforms!: Phaser.Physics.Arcade.StaticGroup;
  collectibleBalls!: Phaser.Physics.Arcade.StaticGroup;
  hazards!: Phaser.Physics.Arcade.StaticGroup;

  background!: Phaser.GameObjects.Graphics;
  environmentIndex = -1;

  powerUps: {
    object: Phaser.GameObjects.Arc;
    type: PowerUpType;
  }[] = [];

  shieldUntil = 0;
  speedBoostUntil = 0;
  doubleScoreUntil = 0;

  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;

  keys!: {
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
  };

  hudText?: Phaser.GameObjects.Text;
  messageText?: Phaser.GameObjects.Text;
  pauseObjects: Phaser.GameObjects.GameObject[] = [];

  score = 0;
  lives = 3;
  collectedBalls = 0;
  totalBalls = 0;
  jumpCount = 0;
  invulnerable = false;

  constructor() {
    super('GameScene');
  }

  preload() {}

  create(data: { level?: number } = {}) {
    this.cursors = this.input.keyboard!.createCursorKeys();

    this.keys = {
      a: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      space: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      w: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      enter: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      r: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      p: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P),
      esc: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      q: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Q)
    };

    if (data.level) {
      this.startLevel(data.level);
    } else {
      this.showMenu();
    }
  }

  createStadiumBackground(environment: number) {
    if (this.background) {
      this.background.destroy();
    }

    const g = this.add.graphics();
    this.background = g;

    g.setScrollFactor(0);
    g.setDepth(-10);

    const skyColors = [
      0x87ceeb,
      0x9bd3e8,
      0x101a3a,
      0xc8e8f5
    ];

    const mountainColors = [
      0x789c91,
      0x647b8b,
      0x34365f,
      0x9bbdd0
    ];

    const hillColors = [
      0x2f855a,
      0x526b57,
      0x252747,
      0xb6d7e8
    ];

    const groundColors = [
      0x269447,
      0x536b45,
      0x20243d,
      0xe5f4fa
    ];

    g.fillStyle(skyColors[environment], 1);
    g.fillRect(0, 0, 1000, 700);

    if (environment === 2) {
      g.fillStyle(0xf8fafc, 1);
      g.fillCircle(820, 110, 35);

      g.fillStyle(0x101a3a, 1);
      g.fillCircle(835, 95, 32);

      g.fillStyle(0xffffff, 0.9);

      for (let i = 0; i < 55; i++) {
        const x = (i * 173) % 1000;
        const y = 20 + ((i * 83) % 260);
        g.fillCircle(x, y, i % 3 === 0 ? 2 : 1);
      }
    } else {
      g.fillStyle(environment === 3 ? 0xffffff : 0xfff4b8, 1);
      g.fillCircle(830, 105, 38);
    }

    // Clouds
    if (environment !== 2) {
      const drawCloud = (x: number, y: number, scale: number) => {
        g.fillStyle(0xffffff, 0.9);
        g.fillEllipse(x, y + 12 * scale, 75 * scale, 30 * scale);
        g.fillCircle(x - 20 * scale, y + 3 * scale, 19 * scale);
        g.fillCircle(x, y - 8 * scale, 25 * scale);
        g.fillCircle(x + 22 * scale, y + 3 * scale, 19 * scale);
      };

      drawCloud(120, 115, 1);
      drawCloud(420, 75, 0.75);
      drawCloud(690, 180, 0.85);
      drawCloud(950, 100, 0.9);
    }

    // Mountains
    g.fillStyle(mountainColors[environment], 1);

    g.fillPoints([
      new Phaser.Geom.Point(0, 390),
      new Phaser.Geom.Point(120, 205),
      new Phaser.Geom.Point(230, 370),
      new Phaser.Geom.Point(370, 190),
      new Phaser.Geom.Point(540, 385),
      new Phaser.Geom.Point(700, 220),
      new Phaser.Geom.Point(850, 380),
      new Phaser.Geom.Point(960, 230),
      new Phaser.Geom.Point(1000, 290),
      new Phaser.Geom.Point(1000, 510),
      new Phaser.Geom.Point(0, 510)
    ], true);

    // Snow caps
    if (environment === 1 || environment === 3) {
      g.fillStyle(0xf0f9ff, 0.95);

      g.fillPoints([
        new Phaser.Geom.Point(120, 205),
        new Phaser.Geom.Point(88, 255),
        new Phaser.Geom.Point(120, 242),
        new Phaser.Geom.Point(145, 265)
      ], true);

      g.fillPoints([
        new Phaser.Geom.Point(370, 190),
        new Phaser.Geom.Point(330, 250),
        new Phaser.Geom.Point(370, 235),
        new Phaser.Geom.Point(410, 260)
      ], true);

      g.fillPoints([
        new Phaser.Geom.Point(700, 220),
        new Phaser.Geom.Point(660, 280),
        new Phaser.Geom.Point(700, 265),
        new Phaser.Geom.Point(740, 285)
      ], true);
    }

    // Hills
    g.fillStyle(hillColors[environment], 1);

    g.fillPoints([
      new Phaser.Geom.Point(0, 410),
      new Phaser.Geom.Point(160, 300),
      new Phaser.Geom.Point(330, 420),
      new Phaser.Geom.Point(510, 315),
      new Phaser.Geom.Point(700, 430),
      new Phaser.Geom.Point(860, 320),
      new Phaser.Geom.Point(1000, 410),
      new Phaser.Geom.Point(1000, 550),
      new Phaser.Geom.Point(0, 550)
    ], true);

    // Ground
    g.fillStyle(groundColors[environment], 1);
    g.fillRect(0, 535, 1000, 165);

    if (environment === 0) {
      for (let i = 0; i < 10; i++) {
        g.fillStyle(i % 2 === 0 ? 0x2da34f : 0x23843f, 0.55);
        g.fillRect(i * 100, 535, 100, 165);
      }

      g.lineStyle(3, 0xffffff, 0.75);
      g.lineBetween(0, 535, 1000, 535);

      g.lineStyle(2, 0x70c879, 0.35);

      for (let i = 0; i < 70; i++) {
        const x = (i * 137) % 1000;
        const y = 550 + ((i * 47) % 140);
        g.lineBetween(x, y, x + 5, y - 8);
      }
    }

    if (environment === 3) {
      g.fillStyle(0xffffff, 0.5);

      for (let i = 0; i < 30; i++) {
        const x = (i * 137) % 1000;
        const y = 540 + ((i * 47) % 150);
        g.fillCircle(x, y, 2);
      }
    }
  }

  getEnvironmentName(index: number) {
    const names = [
      'GREEN STADIUM',
      'MOUNTAIN AREA',
      'NIGHT STADIUM',
      'SNOW AREA'
    ];

    return names[index] || 'UNKNOWN';
  }

  updateEnvironment() {
    const distance = this.playerPhysics.x;

    const newIndex = Math.min(
      3,
      Math.floor(distance / ENVIRONMENT_DISTANCE)
    );

    if (newIndex === this.environmentIndex) return;

    this.environmentIndex = newIndex;
    this.createStadiumBackground(newIndex);

    this.showMessage(this.getEnvironmentName(newIndex));
  }

  showMenu() {
    this.gameState = 'menu';
    this.cameras.main.setBackgroundColor('#87ceeb');

    this.createStadiumBackground(0);

    this.add.rectangle(500, 350, 1000, 700, 0x000000, 0.25)
      .setScrollFactor(0).setDepth(0);

    this.add.text(500, 150, 'DECODIFY', {
      fontSize: '65px',
      color: '#ffffff',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(1);

    this.add.text(500, 225, 'MESSI FOOTBALL ADVENTURE', {
      fontSize: '24px',
      color: '#facc15',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(1);

    this.add.text(500, 285, '12,000 METERS ADVENTURE', {
      fontSize: '22px',
      color: '#ffffff',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(1);

    const level1 = this.add.text(500, 370, 'LEVEL 1', {
      fontSize: '30px',
      color: '#ffffff',
      backgroundColor: '#15803d',
      padding: { x: 35, y: 15 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(1);

    const level2 = this.add.text(500, 465, 'LEVEL 2', {
      fontSize: '30px',
      color: '#ffffff',
      backgroundColor: '#2563eb',
      padding: { x: 35, y: 15 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(1);

    level1.on('pointerdown', () => this.startLevel(1));
    level2.on('pointerdown', () => this.startLevel(2));

    this.add.text(500, 550, 'Press ENTER to start Level 1', {
      fontSize: '20px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(1);

    this.add.text(500, 625, 'Move: A / D or Arrows     Jump: SPACE / W / UP', {
      fontSize: '17px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(1);
  }

  createFootballer(x: number, y: number) {
    const player = this.add.container(x, y);

    const backHair = this.add.ellipse(-5, -47, 31, 34, 0x29201b);
    const face = this.add.ellipse(5, -43, 25, 29, 0xf1c49b);
    const frontHair = this.add.ellipse(2, -56, 25, 13, 0x29201b);
    const eye = this.add.circle(11, -46, 2, 0x111111);

    const nose = this.add.triangle(
      18, -39, 0, 0, 8, 3, 0, 6, 0xf1c49b
    );

    const ear = this.add.circle(-7, -42, 4, 0xe9b78f);
    const neck = this.add.rectangle(0, -25, 9, 12, 0xf1c49b);

    const jersey = this.add.rectangle(0, -7, 32, 36, 0xffffff);
    const stripe1 = this.add.rectangle(-9, -7, 5, 34, 0x75c9ed);
    const stripe2 = this.add.rectangle(1, -7, 5, 34, 0x75c9ed);
    const stripe3 = this.add.rectangle(11, -7, 4, 34, 0x75c9ed);

    const arm = this.add.rectangle(13, -5, 9, 29, 0xf1c49b);
    arm.setRotation(-0.15);

    const shorts = this.add.rectangle(0, 17, 32, 17, 0x172554);

    this.leftLegGroup = this.add.container(-5, 17);
    this.rightLegGroup = this.add.container(7, 17);

    this.leftLegGroup.add([
      this.add.rectangle(0, 19, 9, 26, 0xf1c49b),
      this.add.rectangle(0, 32, 9, 13, 0xffffff),
      this.add.rectangle(3, 40, 17, 9, 0x111111)
    ]);

    this.rightLegGroup.add([
      this.add.rectangle(0, 19, 9, 26, 0xf1c49b),
      this.add.rectangle(0, 32, 9, 13, 0xffffff),
      this.add.rectangle(3, 40, 17, 9, 0x111111)
    ]);

    player.add([
      backHair, face, ear, frontHair, eye, nose, neck,
      jersey, stripe1, stripe2, stripe3, arm, shorts,
      this.leftLegGroup, this.rightLegGroup
    ]);

    player.setScale(PLAYER_SCALE);

    return player;
  }

  createEnemyFootballer(x: number, y: number) {
    const enemy = this.add.container(x, y);

    const backHair = this.add.ellipse(-5, -47, 31, 34, 0x171717);
    const face = this.add.ellipse(5, -43, 25, 29, 0xe6ad84);
    const frontHair = this.add.ellipse(2, -56, 25, 13, 0x171717);
    const eye = this.add.circle(11, -46, 2, 0x111111);

    const nose = this.add.triangle(
      18, -39, 0, 0, 8, 3, 0, 6, 0xe6ad84
    );

    const ear = this.add.circle(-7, -42, 4, 0xd99c75);
    const neck = this.add.rectangle(0, -25, 9, 12, 0xe6ad84);

    const jersey = this.add.rectangle(0, -7, 32, 36, 0xef4444);
    const stripe1 = this.add.rectangle(-9, -7, 4, 34, 0xffffff);
    const stripe2 = this.add.rectangle(1, -7, 4, 34, 0xffffff);
    const stripe3 = this.add.rectangle(11, -7, 4, 34, 0xffffff);

    const arm = this.add.rectangle(13, -5, 9, 29, 0xe6ad84);
    arm.setRotation(-0.15);

    const shorts = this.add.rectangle(0, 17, 32, 17, 0x111827);

    const leftLeg = this.add.container(-5, 17);
    const rightLeg = this.add.container(7, 17);

    leftLeg.add([
      this.add.rectangle(0, 19, 9, 26, 0xe6ad84),
      this.add.rectangle(0, 32, 9, 13, 0xffffff),
      this.add.rectangle(3, 40, 17, 9, 0x111111)
    ]);

    rightLeg.add([
      this.add.rectangle(0, 19, 9, 26, 0xe6ad84),
      this.add.rectangle(0, 32, 9, 13, 0xffffff),
      this.add.rectangle(3, 40, 17, 9, 0x111111)
    ]);

    enemy.add([
      backHair, face, ear, frontHair, eye, nose, neck,
      jersey, stripe1, stripe2, stripe3, arm, shorts,
      leftLeg, rightLeg
    ]);

    enemy.setScale(PLAYER_SCALE);

    return enemy;
  }

  syncPlayerVisual() {
    if (!this.player || !this.playerPhysics) return;

    const groundAlignedY =
      this.playerPhysics.y +
      PLAYER_BODY_HEIGHT / 2 -
      PLAYER_VISUAL_BOTTOM * PLAYER_SCALE;

    this.player.setPosition(this.playerPhysics.x, groundAlignedY);
  }

  setFacingDirection(direction: 'left' | 'right') {
    if (direction === 'right') {
      this.facingRight = true;
      this.player.setScale(PLAYER_SCALE, PLAYER_SCALE);
    } else {
      this.facingRight = false;
      this.player.setScale(-PLAYER_SCALE, PLAYER_SCALE);
    }
  }

  startWalkingAnimation() {
    if (this.isWalking) return;

    this.isWalking = true;

    const leftTween = this.tweens.add({
      targets: this.leftLegGroup,
      angle: { from: -30, to: 30 },
      duration: 180,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const rightTween = this.tweens.add({
      targets: this.rightLegGroup,
      angle: { from: 30, to: -30 },
      duration: 180,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.walkTweens = [leftTween, rightTween];
  }

  stopWalkingAnimation() {
    if (!this.isWalking) return;

    this.isWalking = false;

    this.walkTweens.forEach(tween => tween.stop());
    this.walkTweens = [];

    this.leftLegGroup.setAngle(0);
    this.rightLegGroup.setAngle(0);
  }

  startLevel(level: number) {
    this.children.removeAll(true);
    this.tweens.killAll();
    this.time.removeAllEvents();

    this.walkTweens = [];
    this.isWalking = false;
    this.facingRight = true;

    this.physics.resume();

    this.level = level;
    this.gameState = 'playing';

    this.score = 0;
    this.lives = 3;
    this.collectedBalls = 0;
    this.totalBalls = 0;
    this.jumpCount = 0;
    this.invulnerable = true;

    this.shieldUntil = 0;
    this.speedBoostUntil = 0;
    this.doubleScoreUntil = 0;

    this.powerUps = [];
    this.environmentIndex = -1;

    this.messageText = undefined;
    this.hudText = undefined;
    this.pauseObjects = [];

    this.physics.world.setBounds(0, 0, LEVEL_WORLD_WIDTH, 700);
    this.cameras.main.setBounds(0, 0, LEVEL_WORLD_WIDTH, 700);
    this.cameras.main.stopFollow();
    this.cameras.main.setScroll(0, 0);

    this.createStadiumBackground(0);
    this.environmentIndex = 0;

    this.platforms = this.physics.add.staticGroup();
    this.collectibleBalls = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();

    const ground = this.add.rectangle(
      LEVEL_WORLD_WIDTH / 2,
      620,
      LEVEL_WORLD_WIDTH,
      60,
      0x334155
    );

    this.physics.add.existing(ground, true);
    this.platforms.add(ground);

    if (level === 1) {
      this.createLevel1();
    } else {
      this.createLevel2();
    }

    this.playerPhysics = this.add.rectangle(
      100, 535, PLAYER_BODY_WIDTH, PLAYER_BODY_HEIGHT, 0xffffff
    );

    this.playerPhysics.setVisible(false);
    this.physics.add.existing(this.playerPhysics);

    const body = this.playerPhysics.body as Phaser.Physics.Arcade.Body;

    body.setCollideWorldBounds(true);
    body.setGravityY(1000);
    body.setSize(PLAYER_BODY_WIDTH, PLAYER_BODY_HEIGHT, true);
    body.updateFromGameObject();

    this.player = this.createFootballer(100, 0);
    this.setFacingDirection('right');
    this.syncPlayerVisual();

    this.physics.add.collider(this.playerPhysics, this.platforms);

    // Finish gate at 12,000 meters
    const finish = this.add.rectangle(
      LEVEL_FINISH_X, 555, 50, 70, 0x22c55e
    );

    this.physics.add.existing(finish, true);

    this.physics.add.overlap(this.playerPhysics, finish, () => {
      if (this.gameState === 'playing') {
        this.endGame(true);
      }
    });

    this.hudText = this.add.text(20, 20, '', {
      fontSize: '18px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    }).setScrollFactor(0).setDepth(10);

    this.updateHUD();

    this.cameras.main.startFollow(
      this.playerPhysics, true, 0.08, 0.08
    );

    this.time.delayedCall(1500, () => {
      if (this.gameState === 'playing') {
        this.invulnerable = false;
      }
    });
  }

  createPlatform(x: number, y: number, width: number, height: number) {
    const shadow = this.add.rectangle(
      x, y + 5, width + 8, height + 8, 0x0f172a
    );

    shadow.setDepth(-1);

    const platform = this.add.rectangle(
      x, y, width, height, 0x334155
    );

    const edge = this.add.rectangle(
      x, y - height / 2 + 3, width, 6, 0xfacc15
    );

    edge.setDepth(1);

    this.physics.add.existing(platform, true);
    this.platforms.add(platform);
  }

  createHazard(x: number, y: number, width: number, height: number) {
    const hazard = this.add.rectangle(
      x, y - 15, width, height, 0xef4444, 0
    );

    this.physics.add.existing(hazard, true);
    this.hazards.add(hazard);

    const enemy = this.createEnemyFootballer(x, y - 30);
    enemy.setDepth(5);
  }

  createBall(x: number, y: number) {
    const ball = this.add.circle(x, y, 13, 0xffffff);

    this.physics.add.existing(ball, true);
    this.collectibleBalls.add(ball);

    this.totalBalls++;
  }

  createPowerUp(x: number, y: number, type: PowerUpType) {
    const colors: Record<PowerUpType, number> = {
      shield: 0x38bdf8,
      speed: 0xf97316,
      life: 0xef4444,
      double: 0xa855f7
    };

    const symbols: Record<PowerUpType, string> = {
      shield: 'S',
      speed: '⚡',
      life: '+',
      double: '2X'
    };

    const powerUp = this.add.circle(
      x, y, 17, colors[type]
    );

    powerUp.setStrokeStyle(3, 0xffffff);

    this.add.text(x, y, symbols[type], {
      fontSize: type === 'double' ? '13px' : '19px',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(3);

    this.physics.add.existing(powerUp, true);

    this.powerUps.push({
      object: powerUp,
      type
    });
  }

  createLevel1() {
    // 18 sections = approximately 12,600 world units
    for (let i = 0; i < 18; i++) {
      this.generateSection(i, false);
    }
  }

  createLevel2() {
    // Same distance, but harder obstacles
    for (let i = 0; i < 18; i++) {
      this.generateSection(i, true);
    }

    // Moving platform in Level 2
    const movingPlatform = this.add.rectangle(
      700, 500, 160, 25, 0x334155
    );

    const movingEdge = this.add.rectangle(
      700, 492, 160, 6, 0xfacc15
    );

    this.physics.add.existing(movingPlatform, true);
    this.platforms.add(movingPlatform);

    this.tweens.add({
      targets: [movingPlatform, movingEdge],
      y: '-=110',
      duration: 1500,
      yoyo: true,
      repeat: -1,
      onUpdate: () => {
        const body = movingPlatform.body as Phaser.Physics.Arcade.StaticBody;
        body.updateFromGameObject();
      }
    });
  }

  generateSection(sectionIndex: number, harder: boolean) {
    const startX = sectionIndex * SECTION_WIDTH;
    const difficulty = sectionIndex;

    const platformWidth = harder
      ? Math.max(85, 150 - difficulty * 3.5)
      : Math.max(110, 180 - difficulty * 4);

    const platformY1 = harder
      ? 450 - difficulty * 5
      : 470 - difficulty * 4;

    const platformY2 = harder
      ? 350 - difficulty * 3
      : 390 - difficulty * 3;

    // Main platforms
    this.createPlatform(
      startX + 250,
      platformY1,
      platformWidth,
      25
    );

    this.createPlatform(
      startX + 520,
      platformY2,
      platformWidth,
      25
    );

    // Footballs
    this.createBall(startX + 120, 550);
    this.createBall(startX + 250, platformY1 - 40);
    this.createBall(startX + 520, platformY2 - 40);

    if (harder) {
      this.createPlatform(
        startX + 390,
        Math.max(240, 285 - difficulty * 2),
        110,
        22
      );

      this.createBall(
        startX + 390,
        Math.max(200, 245 - difficulty * 2)
      );

      // More hazards in Level 2
      this.createHazard(
        startX + 370,
        590,
        75,
        30
      );

      this.createHazard(
        startX + 640,
        590,
        85,
        30
      );

      if (sectionIndex >= 2) {
        this.createHazard(
          startX + 100,
          590,
          70,
          30
        );
      }

      if (sectionIndex >= 6 && sectionIndex % 2 === 0) {
        this.createHazard(
          startX + 500,
          590,
          80,
          30
        );
      }
    } else {
      this.createHazard(
        startX + 640,
        590,
        80,
        30
      );

      if (sectionIndex >= 2) {
        this.createHazard(
          startX + 370,
          590,
          75,
          30
        );
      }

      if (sectionIndex >= 4) {
        this.createPlatform(
          startX + 370,
          Math.max(260, 300 - difficulty * 2),
          140,
          25
        );

        this.createBall(
          startX + 370,
          Math.max(220, 260 - difficulty * 2)
        );
      }
    }

    // Power-ups appear every three sections
    if (sectionIndex > 0 && sectionIndex % 3 === 0) {
      const types: PowerUpType[] = [
        'shield',
        'speed',
        'life',
        'double'
      ];

      const type = types[(sectionIndex / 3 - 1) % types.length];

      this.createPowerUp(
        startX + 170,
        550,
        type
      );
    }
  }

  checkBallCollection() {
    if (this.gameState !== 'playing') return;

    const playerBounds = this.playerPhysics.getBounds();

    for (const item of [...this.collectibleBalls.getChildren()]) {
      const ball = item as Phaser.GameObjects.Arc;

      if (!ball.active) continue;

      if (
        Phaser.Geom.Intersects.RectangleToRectangle(
          playerBounds, ball.getBounds()
        )
      ) {
        this.collectBall(ball);
      }
    }
  }

  collectBall(ball: Phaser.GameObjects.Arc) {
    if (!ball.active || this.gameState !== 'playing') return;

    ball.destroy();

    this.collectedBalls++;

    const multiplier = this.time.now < this.doubleScoreUntil ? 2 : 1;
    this.score += 10 * multiplier;

    this.playSound('collect');
    this.updateHUD();
  }

  checkPowerUpCollection() {
    if (this.gameState !== 'playing') return;

    const playerBounds = this.playerPhysics.getBounds();

    for (const item of this.powerUps) {
      if (!item.object.active) continue;

      if (
        Phaser.Geom.Intersects.RectangleToRectangle(
          playerBounds,
          item.object.getBounds()
        )
      ) {
        this.collectPowerUp(item.object, item.type);
      }
    }

    this.powerUps = this.powerUps.filter(item => item.object.active);
  }

  collectPowerUp(
    object: Phaser.GameObjects.Arc,
    type: PowerUpType
  ) {
    if (!object.active || this.gameState !== 'playing') return;

    object.destroy();

    if (type === 'shield') {
      this.shieldUntil = this.time.now + 7000;
      this.showMessage('SHIELD ACTIVATED!');
    }

    if (type === 'speed') {
      this.speedBoostUntil = this.time.now + 7000;
      this.showMessage('SPEED BOOST!');
    }

    if (type === 'life') {
      this.lives = Math.min(MAX_LIVES, this.lives + 1);
      this.showMessage('EXTRA LIFE +1!');
    }

    if (type === 'double') {
      this.doubleScoreUntil = this.time.now + 10000;
      this.showMessage('DOUBLE SCORE!');
    }

    this.playSound('collect');
    this.updateHUD();
  }

  checkHazardCollision() {
    if (
      this.invulnerable ||
      this.time.now < this.shieldUntil ||
      this.gameState !== 'playing'
    ) return;

    const playerBounds = this.playerPhysics.getBounds();

    for (const item of this.hazards.getChildren()) {
      const hazard = item as Phaser.GameObjects.Rectangle;

      if (!hazard.active) continue;

      if (
        Phaser.Geom.Intersects.RectangleToRectangle(
          playerBounds, hazard.getBounds()
        )
      ) {
        this.hitHazard(hazard);
        return;
      }
    }
  }

  respawnPlayer(hazard: Phaser.GameObjects.Rectangle) {
    const body = this.playerPhysics.body as Phaser.Physics.Arcade.Body;
    const hazardBounds = hazard.getBounds();

    const playerHalfWidth = PLAYER_BODY_WIDTH / 2;
    const safeGap = 30;

    const spawnCenterX =
      hazardBounds.left - playerHalfWidth - safeGap;

    const spawnCenterY = 535;

    this.playerPhysics.setPosition(spawnCenterX, spawnCenterY);

    body.updateFromGameObject();
    body.reset(body.x, body.y);

    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);

    this.stopWalkingAnimation();
    this.setFacingDirection('right');

    this.syncPlayerVisual();

    this.player.setAlpha(1);
    this.jumpCount = 0;
  }

  hitHazard(hazard: Phaser.GameObjects.Rectangle) {
    if (
      this.invulnerable ||
      this.time.now < this.shieldUntil ||
      this.gameState !== 'playing'
    ) return;

    this.invulnerable = true;

    this.lives--;
    this.updateHUD();

    if (this.lives <= 0) {
      this.endGame(false);
      return;
    }

    this.respawnPlayer(hazard);

    this.tweens.add({
      targets: this.player,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 5
    });

    this.time.delayedCall(1500, () => {
      if (this.gameState !== 'playing') return;

      this.player.setAlpha(1);
      this.invulnerable = false;
    });
  }

  updateHUD() {
    if (!this.hudText || !this.playerPhysics) return;

    const distance = Math.min(
      TOTAL_DISTANCE,
      Math.floor(this.playerPhysics.x)
    );

    const environment = this.getEnvironmentName(this.environmentIndex);

    const activePowerUps: string[] = [];

    if (this.time.now < this.shieldUntil) {
      activePowerUps.push('Shield');
    }

    if (this.time.now < this.speedBoostUntil) {
      activePowerUps.push('Speed');
    }

    if (this.time.now < this.doubleScoreUntil) {
      activePowerUps.push('2X Score');
    }

    const powerUpText = activePowerUps.length
      ? `\nActive: ${activePowerUps.join(' | ')}`
      : '';

    this.hudText.setText(
      `Level: ${this.level}   ${environment}\n` +
      `Distance: ${distance.toLocaleString()}/12,000m   ` +
      `Score: ${this.score}   Lives: ${this.lives}/${MAX_LIVES}\n` +
      `Footballs: ${this.collectedBalls}/${this.totalBalls}` +
      powerUpText
    );
  }

  showMessage(message: string) {
    this.messageText?.destroy();

    this.messageText = this.add.text(500, 100, message, {
      fontSize: '22px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 5,
      backgroundColor: '#000000',
      padding: { x: 15, y: 10 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(11);

    this.time.delayedCall(1500, () => {
      this.messageText?.destroy();
      this.messageText = undefined;
    });
  }

  playSound(type: 'jump' | 'collect' | 'gameover') {
    try {
      const audioManager = this.sound as Phaser.Sound.WebAudioSoundManager;
      const context = audioManager.context;

      if (!context) return;
      if (context.state === 'suspended') void context.resume();

      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.connect(gain);
      gain.connect(context.destination);

      let frequency = 400;
      let duration = 0.15;
      let soundType: OscillatorType = 'sine';

      if (type === 'jump') {
        frequency = 350;
        duration = 0.13;
        soundType = 'square';
      }

      if (type === 'collect') {
        frequency = 750;
        duration = 0.22;
      }

      if (type === 'gameover') {
        frequency = 180;
        duration = 0.55;
        soundType = 'sawtooth';
      }

      oscillator.type = soundType;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);

      if (type === 'collect') {
        oscillator.frequency.exponentialRampToValueAtTime(
          1100, context.currentTime + duration
        );
      }

      if (type === 'gameover') {
        oscillator.frequency.exponentialRampToValueAtTime(
          65, context.currentTime + duration
        );
      }

      gain.gain.setValueAtTime(0.18, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001, context.currentTime + duration
      );

      oscillator.start(context.currentTime);
      oscillator.stop(context.currentTime + duration);
    } catch (error) {
      console.log('Sound could not play:', error);
    }
  }

  endGame(won: boolean) {
    this.stopWalkingAnimation();

    this.gameState = won ? 'complete' : 'gameover';
    this.physics.pause();

    if (!won) this.playSound('gameover');

    const message = won
      ? this.level === 1 ? 'LEVEL 1 COMPLETED!' : 'YOU WON THE GAME!'
      : 'GAME OVER!';

    this.add.rectangle(500, 350, 570, 310, 0x000000, 0.88)
      .setScrollFactor(0).setDepth(20);

    this.add.text(500, 260, message, {
      fontSize: '36px',
      color: won ? '#22c55e' : '#ef4444',
      fontStyle: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    this.add.text(500, 325, `Score: ${this.score}`, {
      fontSize: '28px',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    this.add.text(
      500, 370,
      `Distance: ${Math.floor(this.playerPhysics.x).toLocaleString()}/12,000m`,
      {
        fontSize: '22px',
        color: '#ffffff'
      }
    ).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    this.add.text(
      500, 435,
      won
        ? this.level === 1
          ? 'Press ENTER for Level 2'
          : 'Press ENTER for Main Menu'
        : 'Press R to restart from the beginning',
      {
        fontSize: '20px',
        color: '#facc15'
      }
    ).setOrigin(0.5).setScrollFactor(0).setDepth(21);
  }

  pauseGame() {
    if (this.gameState !== 'playing') return;

    this.stopWalkingAnimation();

    this.gameState = 'paused';
    this.physics.pause();

    const bg = this.add.rectangle(500, 350, 450, 220, 0x000000, 0.85)
      .setScrollFactor(0).setDepth(20);

    const title = this.add.text(500, 300, 'PAUSED', {
      fontSize: '45px',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    const resume = this.add.text(500, 370, 'Press P / ESC to Resume', {
      fontSize: '22px',
      color: '#facc15'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    const quit = this.add.text(500, 420, 'Press Q to Main Menu', {
      fontSize: '20px',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    this.pauseObjects = [bg, title, resume, quit];
  }

  resumeGame() {
    this.pauseObjects.forEach(object => object.destroy());
    this.pauseObjects = [];

    this.gameState = 'playing';
    this.physics.resume();
  }

  update() {
    if (this.gameState === 'menu') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.enter)) {
        this.startLevel(1);
      }
      return;
    }

    if (this.gameState === 'gameover') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.r)) {
        this.scene.restart({ level: this.level });
      }
      return;
    }

    if (this.gameState === 'complete') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.enter)) {
        if (this.level === 1) {
          this.scene.restart({ level: 2 });
        } else {
          this.scene.restart();
        }
      }
      return;
    }

    if (this.gameState === 'paused') {
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.p) ||
        Phaser.Input.Keyboard.JustDown(this.keys.esc)
      ) {
        this.resumeGame();
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.q)) {
        this.scene.restart();
      }
      return;
    }

    if (this.gameState !== 'playing') return;

    const body = this.playerPhysics.body as Phaser.Physics.Arcade.Body;

    this.checkHazardCollision();

    if (this.gameState !== 'playing') return;

    if (
      Phaser.Input.Keyboard.JustDown(this.keys.p) ||
      Phaser.Input.Keyboard.JustDown(this.keys.esc)
    ) {
      this.pauseGame();
      return;
    }

    this.updateEnvironment();

    const currentSpeed = this.time.now < this.speedBoostUntil
      ? 350
      : 250;

    if (this.cursors.left.isDown || this.keys.a.isDown) {
      body.setVelocityX(-currentSpeed);
      this.setFacingDirection('left');
    } else if (this.cursors.right.isDown || this.keys.d.isDown) {
      body.setVelocityX(currentSpeed);
      this.setFacingDirection('right');
    } else {
      body.setVelocityX(0);
    }

    if (
      Math.abs(body.velocity.x) > 5 &&
      (body.blocked.down || body.touching.down)
    ) {
      this.startWalkingAnimation();
    } else {
      this.stopWalkingAnimation();
    }

    if (body.blocked.down || body.touching.down) {
      this.jumpCount = 0;
    }

    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up);

    if (jumpPressed && this.jumpCount < 2) {
      body.setVelocityY(-480);
      this.jumpCount++;
      this.playSound('jump');
    }

    this.syncPlayerVisual();
    this.checkBallCollection();
    this.checkPowerUpCollection();
    this.updateHUD();
  }
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1000,
  height: 700,
  backgroundColor: '#87ceeb',
  parent: 'game',

  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1000,
    height: 700
  },

  physics: {
    default: 'arcade',
    arcade: {
      debug: false
    }
  },

  scene: [GameScene]
};

new Phaser.Game(config);
