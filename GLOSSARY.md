# SortingAlgo

An interactive sorting visualizer where learners watch algorithms run step by step, race them against each other, and test what they've understood. A few concept pages under /learn (binary heap, binary search tree, topological sort, Kruskal) support it.

## Language

**Guess mode**:
A way of playing a run where playback stops just before a key moment and asks the learner what happens next, keeping score and streak.
_Avoid_: Game mode, quiz

**Key moment**:
The decision in a run that best shows how its algorithm works, such as how far insertion sort slides a value or where quick sort's pivot lands. Guess mode asks about key moments.
_Avoid_: Step, event

**Run**:
Every frame of one algorithm on one input, worked out before playback starts. The run on stage is the one the learner is watching; a race has one run per racer.
_Avoid_: Animation, execution

**Module**:
One visualizer of the app with its own algorithms, inputs and tour: sorting, or the graphs and data-structures modules behind the /learn concept pages.
_Avoid_: Section, category, visualizer type

**View**:
How a module shows its runs: single (one run on stage) or race (several racers side by side on the same input).
_Avoid_: Mode, layout

**Racer**:
An algorithm taking part in a race; it gets one run and one lane.
_Avoid_: Competitor, lane, contestant

**Input**:
What a run works on: the array (sorting), the graph, or the operations on a tree or heap.
_Avoid_: Data, dataset, array (outside sorting)

**New input**:
Swapping the module's input for another of the same kind (another array, another graph, another set of operations), so the learner can watch the same algorithm on something fresh.
_Avoid_: New run, new array (outside sorting), shuffle

**Pace**:
The pacing profile of a kind of run (single or race) that sets how fast 1× plays, so the run takes a comfortable time. The speed presets are multiples of it.
_Avoid_: Base speed, tempo
