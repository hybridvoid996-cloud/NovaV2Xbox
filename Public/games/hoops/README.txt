Nova Hoops - Mixamo files (mixamo.com, free Adobe account)

Save every file into THIS folder (Public/games/hoops/) with exactly the name on the left.
Then tell Claude "the Mixamo files are in" - it will switch players.json to "mixamo": true and wire them up.

CHARACTER (Characters tab -> search "Remy" -> click it -> Use this character -> Download)
  player.fbx         Format: FBX Binary(.fbx)   Pose: T-pose

ANIMATIONS (Animations tab, Remy selected). For each one: search the name, click it,
tick "In Place" if that box shows up, then Download with:
  Format: FBX Binary(.fbx)   Skin: Without Skin   Frames per Second: 30   Keyframe Reduction: none

  idle.fbx           "Breathing Idle"
  run.fbx            "Running"            (tick In Place)
  dribble.fbx        "Dribble"            (the one described "Dribbling Basketball With Right Arm")
  dribble_run.fbx    "Jogging"            (tick In Place - the ball bounce is added by the game)
  shoot.fbx          "Jump"               (the plain standing jump; the game adds the shooting arms)
  strafe_left.fbx    "Left Strafe"        (tick In Place - defensive slide)
  strafe_right.fbx   "Right Strafe"       (tick In Place)
  victory.fbx        "Victory"            (celebration after a win)

Mixamo has no jump-shot, layup or dunk animations, so those stay the game's own animations.
