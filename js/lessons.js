// The course. Blocks: p text, h heading, cards [[cards,label,note]], list, steps, bars [[label,0..100,text]], table, tip, w widget
export const CHAPTERS = [
  { id: 'basics', t: 'The basics', d: 'Rules, hand rankings and how a hand is played.', c: 'mango', L: [
    { id: 'goal', t: 'What poker is', m: 2, b: [
      ['p', 'Poker is a betting game played with cards. Everyone puts chips into the middle, and one player takes them. You can win in two ways:'],
      ['steps', [['Show the best hand', 'At the end, the strongest five cards win the pot.'], ['Make everyone else fold', 'If nobody calls your bet, you win without showing anything.']]],
      ['p', 'The second way is what makes poker a game of skill. Your cards matter, and so does the story your bets tell.'],
      ['p', 'This table plays **No-Limit Texas Hold’em**, the most popular form of the game. You get two private cards. Five more are dealt face up for everyone. You make the best five-card hand from those seven.'],
      ['cards', [['As Kd', 'Your two cards', 'Only you can see them'], ['Ah 7c Ks 2d Tc', 'The board', 'Shared by everyone']]],
      ['p', 'Here your best five are A A K K 10: two pair, aces and kings.'],
      ['tip', 'All chips here are practice chips with no value. Lose as many as you like. That is how you learn.']],
      q: [['You bet and everybody folds. What happens?', ['You win the pot', 'You must show your cards', 'The hand is replayed'], 0, 'When the last opponent folds, the pot is yours and you never have to show.'], ['How many cards make a poker hand in Hold’em?', ['Two', 'Five', 'Seven'], 1, 'You choose the best five from the seven available.']] },
    { id: 'ranks', t: 'Hand rankings', m: 4, b: [
      ['p', 'Learn this order first. Everything else in poker builds on it. The percentages show how often each hand turns up when you see all seven cards.'],
      ['w', 'ladder'],
      ['h', 'Three things people get wrong'],
      ['list', ['A flush beats a straight.', 'Three of a kind beats two pair, even two pair with aces.', 'An ace can be low in a straight: A 2 3 4 5 counts. It cannot wrap around: Q K A 2 3 is nothing.']]],
      q: [['Which wins?', ['Straight', 'Flush', 'Three of a kind'], 1, 'Flush beats straight, and straight beats three of a kind.'], ['Which is a straight?', ['J Q K A 2', 'A 2 3 4 5', '2 3 4 5 7'], 1, 'The ace plays low here. Straights never wrap past the ace.'], ['Two pair or three of a kind: which is stronger?', ['Two pair', 'Three of a kind'], 1, 'Three of a kind is harder to make, so it ranks higher.']] },
    { id: 'flow', t: 'How a hand is played', m: 4, b: [
      ['p', 'Every hand follows the same path. Step through one here.'], ['w', 'stepper'],
      ['p', 'The **dealer button** moves one seat to the left after every hand. The two players after it post the **small blind** and **big blind**, forced bets that give everyone something to play for.']],
      q: [['How many cards come on the flop?', ['One', 'Two', 'Three'], 2, 'Three on the flop, one on the turn, one on the river.'], ['Why do blinds exist?', ['To give every hand a pot worth fighting for', 'To punish the dealer', 'To pay the house'], 0, 'Without blinds, everyone could wait for aces forever.']] },
    { id: 'betting', t: 'Betting rules', m: 4, b: [
      ['list', ['**Check**: pass without betting, allowed when nobody has bet.', '**Bet**: put chips in first.', '**Call**: match the current bet.', '**Raise**: increase it. A raise must be at least as big as the last one.', '**Fold**: give up your cards and anything you already put in.', '**All-in**: bet everything you have. You can never be forced out for having too few chips.']],
      ['h', 'The minimum raise'], ['p', 'If someone bets 10, the smallest raise is to 20. If someone then makes it 35, that was a raise of 15, so the next raise must be to at least 50.'],
      ['h', 'Side pots'], ['p', 'If you are all-in for 40 and two others keep betting, you can only win 40 from each of them. Their extra chips go into a **side pot** that you cannot win.'],
      ['w', 'sidepot'], ['tip', 'In a live game, say “raise to 40” before you move chips. Going back to your stack for more is a “string bet” and is not allowed.']],
      q: [['Someone bets 20, someone raises to 60. What is the smallest re-raise?', ['To 80', 'To 100', 'To 120'], 1, 'The last raise was 40 more, so you must add at least 40: 60 + 40 = 100.'], ['You are all-in for 30 against two players who each put in 100. What is the most you can win?', ['90', '230', '200'], 0, 'You can match 30 from each player, plus your own 30.']] },
    { id: 'kickers', t: 'Kickers, ties and the nuts', m: 3, b: [
      ['p', 'When two players have the same pair, the side cards decide. They are called **kickers**.'],
      ['cards', [['As Kd', 'You', 'Pair of aces, king kicker'], ['Ah Jc', 'Opponent', 'Pair of aces, jack kicker'], ['Ac 9s 6d 4h 2c', 'Board', 'You win with the king']]],
      ['p', 'If the best five cards are the same for both players, they split the pot. Suits never break ties.'],
      ['h', 'The nuts'], ['p', '**The nuts** is the best hand anyone could have on this board. Get used to asking what it is: it tells you how worried to be.'],
      ['cards', [['Kh 9h 4h 7c 2s', 'Three hearts, no pair', 'The nuts is the ace-high flush'], ['Kh Kd 9c 4s 2h', 'A paired board', 'The nuts is four kings'], ['Qh Jd 8c 4s 2h', 'No pair, no flush', 'The nuts is a straight: 10 9 makes Q J 10 9 8']]]],
      q: [['Board: K K 7 4 2. You hold A 9, they hold A Q. Who wins?', ['You', 'They do', 'Split'], 1, 'Both have a pair of kings with an ace. The next card is a queen against a nine.'], ['Board: A K Q J 10, no flush possible. You hold 7 7. Result?', ['You lose', 'Split pot', 'You win'], 1, 'The board is the best hand for everyone, so everyone still in shares it.']] },
    { id: 'manners', t: 'Showdown and table manners', m: 2, b: [
      ['p', 'If two or more players are left after the river betting, they show. The last player to bet or raise shows first. If the river was checked, the first player left of the button shows first.'],
      ['list', ['Act in turn. Acting early gives information away and helps someone unfairly.', 'Keep your cards visible and protected.', 'Do not talk about a hand you folded while others are still playing.', 'If you have the winner, show it right away. Making someone wait is called a slow roll, and nobody likes it.', 'Never criticise how someone else plays. You want them to keep playing that way.']]],
      q: [['The river goes bet, call. Who shows first?', ['The caller', 'The bettor', 'Whoever wants to'], 1, 'The last aggressor shows first.']] }] },
  { id: 'preflop', t: 'Before the flop', d: 'Which hands to play, from which seat, for how much.', c: 'coral', L: [
    { id: 'position', t: 'Position', m: 4, b: [
      ['p', 'Position means when you act. Acting last is the biggest built-in advantage in poker, because you see what everyone does before you decide.'], ['w', 'seats'],
      ['p', 'That is why good players play many more hands on the button than in early position. The same cards make more money there.'],
      ['bars', [['Under the gun', 17, 'about 17% of hands'], ['Hijack', 21, 'about 21%'], ['Cutoff', 29, 'about 29%'], ['Button', 45, 'about 45%']]],
      ['tip', 'If you change one thing in your game today: play fewer hands early and more on the button.']],
      q: [['Which seat acts last on the flop, turn and river?', ['Big blind', 'Button', 'Under the gun'], 1, 'The button is last on every street after the flop.'], ['Why is acting last good?', ['You get better cards', 'You decide with more information', 'You pay less'], 1, 'You already know who checked and who bet.']] },
    { id: 'hands', t: 'Starting hands', m: 5, b: [
      ['p', 'There are 169 different starting hands. Most should be folded. These charts show which hands to open with a raise when everyone before you has folded, six-handed with 100 big blinds.'], ['w', 'ranges'],
      ['h', 'How to read the grid'], ['p', 'Pairs run down the diagonal. **Suited** hands are above it, **offsuit** below. AKs means ace-king of the same suit. AKo means different suits.'],
      ['h', 'Why these hands'], ['list', ['**Big pairs** are ahead right now.', '**Big aces and broadway cards** make top pair with a good kicker.', '**Suited connectors** such as 8♠ 7♠ make straights and flushes that win big pots.', '**Weak offsuit hands** such as K4o make second-best hands, and second best is what costs money.']]],
      q: [['K♣ 6♦ under the gun. What do you do?', ['Raise', 'Call', 'Fold'], 2, 'Far outside the range. When you hit a king, someone with a better king gets paid.'], ['Which is better in general?', ['A♠ 5♠', 'A♠ 5♦'], 0, 'Suited hands win a few percent more and make the nut flush.']] },
    { id: 'raising', t: 'Raise or fold', m: 3, b: [
      ['p', 'If you are first in and your hand is good enough to play, raise. Just calling the big blind is called **limping**, and it gives up the chance to win the pot right away.'],
      ['steps', [['First in', 'Raise to about 2.5 big blinds.'], ['Players already limped', 'Raise to about 2.5 plus one more for each limper.'], ['Tournament with antes', 'Around 2 to 2.3 big blinds is enough.']]],
      ['p', 'Use the same size with every hand. If you raise bigger with aces, people will notice.']],
      q: [['Everyone folds to you on the button with A♦ 8♦. Best play at 1/2 blinds?', ['Call 2', 'Raise to 5', 'Go all-in'], 1, 'Raise to about 2.5 big blinds. You often win the blinds at once, and you have position if called.']] },
    { id: 'threebet', t: 'When someone raises first', m: 4, b: [
      ['p', 'A raise means strength, so you need a better hand to continue than you would need to open. This is the **gap**. You have three options:'],
      ['steps', [['Re-raise (3-bet)', 'With your best hands, to about 3 times the raise. A few suited aces such as A5s work as bluffs, because your ace makes it less likely they hold AA or AK.'], ['Call', 'With hands that play well but do not want a huge pot: middle pairs, suited broadways, suited connectors. Best with position.'], ['Fold', 'With everything else. KJo and A9o look nice and lose money against an early raise.']]], ['w', 'ranges', { mode: 'vs' }],
      ['tip', 'Pay attention to who raised. Walt raises about one hand in ten. Kenji raises nearly half. The same hand can be a fold against one and a re-raise against the other.']],
      q: [['Walt, who almost never raises, opens under the gun. You have A♣ J♦. Best play?', ['Re-raise', 'Call', 'Fold'], 2, 'Against a tight early raise, AJ is often dominated by AQ, AK and big pairs.'], ['Why is A♠ 5♠ a good 3-bet bluff?', ['It is likely ahead', 'It blocks AA and AK and can still flop well', 'It cannot lose'], 1, 'Holding an ace removes combinations of the hands you fear.']] },
    { id: 'blinds', t: 'Playing the blinds', m: 3, b: [
      ['p', 'The blinds lose money for everyone in the long run, because you pay before seeing your cards and then act first on every later street. The goal is to lose less.'],
      ['list', ['**Big blind**: you already have chips in, so you get a discount. Defend with more hands, especially against late raises and small sizes.', '**Small blind**: the worst seat. Mostly raise or fold. Calling leaves you out of position with a player still behind you.']],
      ['p', 'Example: the button raises to 5 at 1/2. You are in the big blind and need 3 more to win a pot of 8. That is 3 ÷ 11, about 27%. Many hands can manage that.']],
      q: [['You are in the big blind and it costs 3 to win a pot of 9. What share of the time must you win to break even?', ['25%', '33%', '50%'], 0, '3 ÷ (9 + 3) = 25%.']] }] },
  { id: 'maths', t: 'The maths', d: 'Pot odds, outs and expected value. Simple arithmetic that pays.', c: 'teal', L: [
    { id: 'odds', t: 'Pot odds', m: 4, b: [
      ['p', 'Pot odds tell you how often you must win for a call to break even. One formula covers it:'], ['big', 'cost of the call ÷ (pot + cost of the call)'], ['w', 'odds'],
      ['p', 'If your chance of winning is higher than that number, call. If it is lower, fold, unless you expect to win more on later streets.'],
      ['table', ['They bet', 'You need'], [['A third of the pot', '20%'], ['Half the pot', '25%'], ['Two thirds', '29%'], ['The full pot', '33%'], ['Twice the pot', '40%']]]],
      q: [['The pot is 60 and they bet 30. You need…', ['25%', '33%', '50%'], 0, 'The pot is now 90. 30 ÷ (90 + 30) = 25%.'], ['You have a 20% chance and face a full-pot bet. Call?', ['Yes', 'No, unless you expect to win much more later'], 1, 'A pot-sized bet needs 33%.']] },
    { id: 'outs', t: 'Outs and the rule of 2 and 4', m: 4, b: [
      ['p', 'An **out** is a card that turns your hand into the likely winner. Count them, then multiply:'], ['steps', [['Two cards to come (flop)', 'Outs × 4 = your rough chance in percent'], ['One card to come (turn)', 'Outs × 2']]], ['w', 'outs'],
      ['table', ['Draw', 'Outs', 'By the river', 'Next card'], [['Inside straight', '4', '17%', '9%'], ['Two overcards', '6', '24%', '13%'], ['Open-ended straight', '8', '32%', '17%'], ['Flush draw', '9', '35%', '19%'], ['Flush draw + open-ended', '15', '54%', '32%']]],
      ['tip', 'Use × 4 only if you will see both cards, for example when someone is all-in. If you may face another bet on the turn, use × 2.']],
      q: [['You have four hearts after the flop. How many outs to a flush?', ['4', '9', '13'], 1, 'Thirteen hearts minus the four you can see.'], ['8 outs on the turn. Rough chance to hit?', ['8%', '16%', '32%'], 1, 'One card to come: 8 × 2 = 16%.']] },
    { id: 'ev', t: 'Expected value', m: 3, b: [
      ['p', '**Expected value** (EV) is what a decision wins on average if you could repeat it thousands of times. Good poker means choosing the option with the highest EV, whatever happens this once.'],
      ['p', 'Example: the pot is 100, someone bets 50, and you win 30% of the time.'], ['steps', [['Win', '30% of the time you gain 150: +45'], ['Lose', '70% of the time you lose 50: −35'], ['Total', '+10 per call. Calling is right, even though you lose most of the time.']]],
      ['p', 'This is why the coach grades your decision and ignores the result. A good call that loses is still a good call.']],
      q: [['You make a correct call and lose. What should you do next time?', ['Fold', 'Make the same call'], 1, 'Results are noisy. Decisions are what you control.'], ['Pot 80, bet 40, you win 20%. EV of calling?', ['−8', '0', '+24'], 0, '20% × 120 = 24, minus 80% × 40 = 32. That is −8.']] },
    { id: 'matchups', t: 'Who is ahead before the flop', m: 3, b: [
      ['p', 'A few match-ups cover nearly every all-in before the flop.'], ['bars', [['A♠ A♥ vs K♠ K♥', 82, 'big pair over pair: 82%'], ['Q♠ Q♥ vs A♦ J♣', 71, 'pair against one overcard: about 71%'], ['A♠ K♦ vs A♥ Q♣', 74, 'dominated: about 74%'], ['8♠ 8♥ vs A♦ K♣', 55, 'pair against two overcards: about 55%'], ['A♠ K♦ vs 7♥ 6♥', 58, 'two high cards against two live low ones: about 58%']]], ['w', 'vs'],
      ['p', 'Nothing is ever close to certain. Aces lose to a random hand about 15% of the time, and against five random hands they win only about half.']],
      q: [['Pocket eights against ace-king is roughly…', ['80 / 20', '55 / 45', '30 / 70'], 1, 'The classic “coin flip”, with the pair slightly ahead.']] },
    { id: 'implied', t: 'Implied odds and stack depth', m: 3, b: [
      ['p', '**Implied odds** count the chips you expect to win later. A small pair flops three of a kind only about 1 time in 8, so calling a raise with 4♠ 4♥ makes sense when stacks are deep enough to win a big pot when you hit.'],
      ['list', ['Rule of thumb for small pairs: the raise should cost no more than about 5% of the smaller stack.', '**Reverse implied odds** are the opposite: hands that win small pots and lose big ones, such as A6 offsuit or a low flush draw.']],
      ['h', 'Stack-to-pot ratio'], ['p', 'Divide the smaller stack by the pot on the flop. That is your **SPR**.'], ['steps', [['Under 3', 'Top pair is usually worth all your chips.'], ['3 to 8', 'Two pair or better is comfortable. Be careful with one pair.'], ['Above 10', 'Big pots need big hands.']]]],
      q: [['How often does a pocket pair flop three of a kind or better?', ['About 1 in 3', 'About 1 in 8', 'About 1 in 20'], 1, 'About 12%.'], ['The pot is 20 and the smaller stack is 40. Top pair, good kicker. Ready to play for it all?', ['Usually yes', 'Usually no'], 0, 'SPR is 2, so top pair is strong enough.']] }] },
  { id: 'postflop', t: 'After the flop', d: 'Reading boards, betting for value, bluffing with a plan.', c: 'coral', L: [
    { id: 'texture', t: 'Board texture', m: 3, b: [
      ['p', 'Before you look at your own hand again, look at the board. Ask who it helps and what draws are possible.'],
      ['cards', [['Kd 7s 2c', 'Dry', 'Few draws. The best hand now usually stays best.'], ['Jh Th 8c', 'Wet', 'Straights and flushes everywhere. Charge draws.'], ['Qs Qd 5h', 'Paired', 'Hard to hit. Small bets work often.'], ['9c 6c 3c', 'One suit', 'One pair shrinks in value fast.']]],
      ['p', 'High cards such as K and A help the player who raised before the flop. Low connected boards such as 7 6 5 help the player who called.']],
      q: [['Which flop is safest for your pair of aces?', ['J♥ 10♥ 9♣', 'K♦ 7♠ 2♣', '8♠ 7♠ 6♠'], 1, 'No straight or flush draws, and few hands have hit it hard.']] },
    { id: 'cbet', t: 'The continuation bet', m: 3, b: [
      ['p', 'You raised, someone called, and the flop came. Betting again is called a **continuation bet**. It works because most hands miss: two unpaired cards make a pair or better only about a third of the time.'],
      ['steps', [['Dry, high board', 'Bet often and small, about a third of the pot.'], ['Wet board', 'Bet less often but bigger, about two thirds, with good hands and strong draws.'], ['Three or more players', 'Slow down. Someone usually has a piece.']]],
      ['p', 'A bet of one third of the pot needs to work only 25% of the time to profit.']],
      q: [['You raised, one player called. Flop K♦ 7♠ 2♣ and you hold A♠ Q♥. Good plan?', ['Bet small', 'Check and give up', 'Go all-in'], 0, 'The board favours your range and they missed most of the time.']] },
    { id: 'value', t: 'Betting for value', m: 3, b: [
      ['p', 'A **value bet** wants a call from a worse hand. Most of your profit comes from these, and most beginners bet too small or not at all.'], ['big', 'Name three worse hands that would call. If you can’t, check.'],
      ['list', ['On the river, bet when you expect to win more than half the time **you get called**.', 'Bet bigger against people who love to call. Dez calls with almost anything, so make him pay.', 'Against tight players, bet smaller or accept a fold.']]],
      q: [['You have top pair, top kicker on the river. Dez, who calls too much, checks. What now?', ['Check behind', 'Bet about two thirds of the pot', 'Bluff'], 1, 'Many worse pairs will pay you. Checking wastes that.'], ['The point of a value bet is to…', ['Make better hands fold', 'Get called by worse hands'], 1, 'Better hands rarely fold. Worse hands pay you.']] },
    { id: 'bluff', t: 'Bluffing', m: 4, b: [
      ['p', 'A bluff wants a better hand to fold. It is maths, not bravery. Divide your bet by the pot after you bet to see how often it must work:'], ['w', 'alpha'],
      ['h', 'Good bluffs have three things'], ['steps', [['A story', 'Your earlier bets fit a strong hand.'], ['The right opponent', 'Bluff thinkers. Never bluff someone who always calls.'], ['A backup', 'A draw that can still win when called. That is a **semi-bluff**, and it is the best kind.']]]],
      q: [['You bet the full pot as a bluff. How often must it work?', ['33%', '50%', '67%'], 1, 'You risk 1 to win 1.'], ['Who should you bluff least?', ['Walt, who folds a lot', 'Dez, who calls everything'], 1, 'A bluff only works if they can fold.'], ['Best hand to bluff the flop with?', ['A flush draw', 'A small pair', 'Nothing at all'], 0, 'It can win at once, or improve when called.']] },
    { id: 'control', t: 'Check-raises and pot control', m: 3, b: [
      ['p', 'Checking is not weakness. Use it for three jobs:'], ['steps', [['Check-raise', 'Check, let them bet, then raise. Do it with very strong hands and some draws.'], ['Pot control', 'With a middling hand, check one street to keep the pot small.'], ['Catch bluffs', 'Against someone like Kenji, checking lets him fire with nothing.']]],
      ['p', 'Match the size of the pot to the size of your hand. Big hands want big pots.']],
      q: [['Second pair on a scary turn, in position. They check. Good option?', ['Check and see the river cheaply', 'Bet the pot'], 0, 'Few worse hands call a big bet, and better ones never fold.']] },
    { id: 'river', t: 'River decisions', m: 3, b: [
      ['p', 'On the river there are no more draws. Your hand is either good or it isn’t, so think in two groups:'], ['list', ['**When you bet**: is it for value or a bluff? Medium hands usually do neither. Check them.', '**When you face a bet**: compare your pot odds with how often they bluff. Against half the pot you need to be right 25% of the time.']],
      ['p', 'Most players at friendly tables do not bluff the river enough. When a quiet player suddenly bets big, believe them.']],
      q: [['Walt has checked and called all hand. On the river he bets the pot. You have one pair. Best play?', ['Call', 'Fold'], 1, 'Tight players who wake up on the river almost always have it.']] }] },
  { id: 'reading', t: 'Reading opponents', d: 'Player types, hand ranges and physical tells.', c: 'mango', L: [
    { id: 'types', t: 'Player types', m: 3, b: [
      ['p', 'Two questions sort almost everyone: how many hands do they play, and do they bet or call? The people at this table are good examples.'], ['w', 'cast'],
      ['p', '**VPIP** is how often someone chooses to put chips in before the flop. **PFR** is how often they raise. A wide gap between the two means a lot of calling.']],
      q: [['VPIP 55, PFR 7. What kind of player?', ['A calling station', 'A tight player', 'A maniac'], 0, 'Plays many hands and rarely raises.'], ['How do you beat a calling station?', ['Bluff more', 'Value bet more and never bluff'], 1, 'They cannot fold, so give them a reason to regret it.']] },
    { id: 'ranging', t: 'Thinking in ranges', m: 4, b: [
      ['p', 'You can rarely name someone’s exact cards. Instead, keep a list of the hands they could have, and cross some off after every action. That list is their **range**.'], ['w', 'narrow'],
      ['p', 'The coach does this for you while you play. Open the range view during a hand to see what an opponent could still hold.']],
      q: [['A tight player raises early, bets the flop, and bets the turn. Their range is now…', ['Wider', 'Narrower and stronger'], 1, 'Every strong action removes weak hands.']] },
    { id: 'tells', t: 'Tells at this table', m: 4, b: [
      ['p', 'Bet sizes and timing are the most reliable tells. Bodies talk too. The people here have habits, and they are consistent enough to use:'], ['w', 'tells'],
      ['p', 'Tells are hints, not proof. On **Shark** tables they show up less often, and sometimes they lie.'], ['tip', 'Drag the view to look around the table. Watch someone’s face right after they look at their cards.']],
      q: [['Old rule of thumb: someone acting weak is often…', ['Weak', 'Strong'], 1, 'People act. Someone who sighs and calls may well have it.']] },
    { id: 'balance', t: 'Balance and exploiting', m: 3, b: [
      ['p', 'A **balanced** strategy mixes strong hands and bluffs so nobody can take advantage of you. Computer solvers search for the version that cannot be beaten, often called **GTO** (game theory optimal).'], ['p', 'An **exploitative** strategy leaves balance behind to attack a specific mistake. If Walt folds too much, bluff him more. If Dez calls too much, stop bluffing him.'],
      ['table', ['Bet size', 'Value : bluffs on the river'], [['Half the pot', '3 : 1'], ['Two thirds', '2.5 : 1'], ['Full pot', '2 : 1']]], ['p', 'Against strangers and strong players, stay close to balanced. Once you spot a leak, go after it.']],
      q: [['An opponent folds far too often to river bets. What do you do?', ['Bluff more', 'Bluff less'], 0, 'Every extra fold is profit for you.']] }] },
  { id: 'pro', t: 'Tournaments and mindset', d: 'Short stacks, prize money, bankroll and staying calm.', c: 'teal', L: [
    { id: 'tourney', t: 'How tournaments differ', m: 3, b: [
      ['p', 'In a **cash game** chips are money and blinds stay the same. In a **tournament** everyone starts with equal chips, blinds keep rising, and you play until you are out or have everything.'], ['list', ['Rising blinds mean you cannot wait forever.', 'Think in big blinds: 2,000 chips is a lot at 10/20 and very little at 200/400.', 'Early on, play as you would in a cash game. Later, steal blinds whenever you can.']], ['w', 'stackzones']],
      q: [['You have 3,000 chips and the blinds are 150/300. How many big blinds?', ['20', '10', '5'], 1, '3,000 ÷ 300 = 10. Time to think all-in or fold.']] },
    { id: 'pushfold', t: 'Short stacks: push or fold', m: 3, b: [
      ['p', 'With about ten big blinds or fewer, a normal raise commits you anyway. Go all-in or fold. The shorter you are and the later your seat, the wider you push.'], ['w', 'push'],
      ['p', 'All-in has **fold equity**: you win the blinds each time nobody calls. Calling an all-in has none, so you need a stronger hand to call than to push.']],
      q: [['Six big blinds, small blind, everyone folds to you with K♦ 7♣. Best play?', ['Fold', 'All-in', 'Limp'], 1, 'Only the big blind is left. A king-high hand is a clear push here.']] },
    { id: 'icm', t: 'Prize money and the bubble', m: 4, b: [
      ['p', 'In a tournament, doubling your chips does not double your prize money. The **Independent Chip Model** (ICM) turns stacks into shares of the prize pool. Try it:'], ['w', 'icm'],
      ['p', 'Losing chips hurts more than winning the same number helps. So near the money (the **bubble**), avoid close all-ins, especially against stacks that can knock you out, and lean on medium stacks who want to survive.']],
      q: [['On the bubble with a medium stack, a bigger stack shoves. How should you call?', ['Tighter than usual', 'Looser than usual'], 0, 'Busting costs you more than doubling gains.']] },
    { id: 'bankroll', t: 'Luck, bankroll and variance', m: 3, b: [
      ['p', 'Short-term results are mostly luck. A solid winner can lose for thousands of hands in a row. Players who do play for money protect themselves with a **bankroll** kept apart from the rest of their life:'], ['bars', [['Cash games', 30, '20 to 30 buy-ins'], ['Tournaments', 100, '100 or more']]],
      ['p', 'Poker for money is not a way to fix money problems. It is legal in some places and not in others, and it is for adults. Everything at this table is free, and you can enjoy the whole game without ever betting a cent.']],
      q: [['You played well and lost for a week. Most likely reason?', ['Bad luck over a small sample', 'You are a bad player'], 0, 'A week is a tiny sample in poker.']] },
    { id: 'tilt', t: 'Tilt and focus', m: 2, b: [
      ['p', '**Tilt** is playing badly because you are upset, bored or too excited. Everyone gets it. Winners notice it earlier.'], ['list', ['Set a stopping point before you start.', 'After a painful hand, sit out one round.', 'Ask whether the decision was good, never whether the result was.', 'Take a few seconds for every big decision, even easy ones. Your timing stays the same and so does your head.']]],
      q: [['You lose a huge pot to a lucky card. Best next step?', ['Win it back quickly with bigger bets', 'Take a short break'], 1, 'Chasing losses is the most expensive habit in poker.']] }] },
  { id: 'beyond', t: 'Beyond Hold’em', d: 'Other poker games and the words people use.', c: 'coral', L: [
    { id: 'variants', t: 'Other poker games', m: 4, b: [
      ['steps', [['Pot-Limit Omaha', 'Four private cards, and you must use exactly two of them with three from the board. Hands run much stronger, so draws to the nuts matter. The most you can bet is the pot.'], ['Omaha Hi-Lo', 'The best high hand and the best low hand (five different cards, 8 or lower) split the pot.'], ['Seven-Card Stud', 'No shared cards. Each player gets seven, four of them face up. Remembering folded cards is a real skill.'], ['Short Deck (6+)', 'Hold’em without 2s to 5s. A flush beats a full house because flushes are rarer.'], ['Five-Card Draw', 'Five private cards and one chance to swap some. The old home-game classic.'], ['2-7 Triple Draw', 'The worst hand wins. Aces are high, and straights and flushes count against you.'], ['HORSE', 'Five games in rotation: Hold’em, Omaha Hi-Lo, Razz, Stud, Stud Hi-Lo.']]],
      ['h', 'The Omaha trap'], ['cards', [['As Kh 8d 3c', 'Your four cards', 'One spade only'], ['Ks 9s 4s 2h Jd', 'Board', 'Three spades']]], ['p', 'You do not have a flush. You must use exactly two of your own cards, and you hold just one spade.']],
      q: [['In Omaha you hold A♠ and no other spade. The board has four spades. Do you have a flush?', ['Yes', 'No'], 1, 'You must play two cards from your hand.']] },
    { id: 'glossary', t: 'Glossary', m: 5, b: [['w', 'glossary']], q: [] }] }
];
export const LESSONS = CHAPTERS.flatMap(c => c.L.map(l => ({ ...l, ch: c.id, col: c.c })));
export const GLOSSARY = `3-bet|The first re-raise before the flop.
Aggressor|The player who made the last bet or raise.
All-in|Betting every chip you have.
Alpha|How often a pure bluff must work: bet ÷ (pot + bet).
Ante|A small forced bet from every player, common in tournaments.
Backdoor draw|A draw that needs both the turn and the river.
Backdoor flush draw|Three of a suit on the flop, needing both of the next cards.
Bad beat|Losing with a hand that was a big favourite.
Bankroll|Money set aside only for poker.
Blind|A forced bet posted before the cards are dealt.
Block bet|A small bet meant to avoid facing a big one.
Blocker|A card in your hand that makes an opponent’s hand less likely.
Bluff-catcher|A hand that beats only bluffs.
Bluff|A bet meant to make a better hand fold.
Board|The shared cards in the middle.
Bounty|A prize for knocking a player out.
Brick|A card that changes nothing.
Broadway|A straight from ten to ace, or any card ten or higher.
Bubble factor|How much more a lost chip hurts than a won chip helps.
Bubble|The point where the next player out wins nothing and everyone left gets paid.
Button|The dealer position. Last to act after the flop.
Buy-in|What it costs to sit down.
Calling station|Someone who calls far too often.
Call|Match the current bet.
Capped range|A range that cannot contain the strongest hands.
Check-raise|Check, then raise after someone bets.
Check|Pass when there is no bet to call.
Chop|Split the pot.
Cold call|Calling a raise without having put money in before.
Combination|One exact pair of cards. Pocket eights have six.
Condensed range|Mostly medium hands.
Connectors|Two cards next to each other, such as 8 7.
Continuation bet|A flop bet by the player who raised before the flop.
Cooler|Two very strong hands meet and nobody did anything wrong.
Cutoff|The seat to the right of the button.
Dominated|Sharing a card with a hand that has a better kicker, such as A 9 against A K.
Donk bet|Betting into the player who had the lead on the previous street.
Double barrel|Betting the flop and the turn.
Drawing dead|No card can save you.
Draw|A hand that needs another card to become strong.
Effective stack|The smaller of two stacks.
Equity realisation|How much of your winning chance you actually collect.
Equity|Your share of the pot if all remaining cards were dealt.
Expected value (EV)|What a play earns on average.
Exploit|Changing your play to punish a mistake.
Fish|Slang for a weak player.
Float|Calling with a plan to take the pot later.
Flop|The first three shared cards.
Flush|Five cards of one suit.
Fold equity|What you gain from the chance that others fold.
Four-bet|The second re-raise before the flop.
Freeroll|A free tournament, or a spot where you can only win or tie.
Full house|Three of a kind plus a pair.
Geometric sizing|Betting the same share of the pot each street so the stacks go in by the river.
GTO|Game theory optimal: play that cannot be exploited.
Gutshot|A straight draw with one card missing in the middle. Four outs.
Heads-up|Two players only.
Hero call|A brave call with a weak hand.
Hijack|The seat two to the right of the button.
ICM|Independent Chip Model: turns chips into prize money.
Implied odds|Chips you expect to win later if you hit.
In position|Acting after your opponent.
Indifferent|When two choices are worth exactly the same.
Isolate|Raise to play against one weak player alone.
Kicker|The side card that breaks ties.
LAG|Loose-aggressive: plays many hands and bets hard.
Lead|Betting before the previous aggressor acts.
Limp|Just calling the big blind before the flop.
Linear range|Strong hands from the top down, no bluffs.
Maniac|Bets and raises with almost anything.
MDF|Minimum defence frequency: how often you must continue so that bluffs do not profit automatically.
Mixed strategy|Playing the same hand in different ways some of the time.
Muck|The pile of folded cards, or to fold without showing.
Nit|A very tight player.
Node lock|Forcing a mistake in a solver to find the best answer to it.
Nut advantage|Having more of the very best hands.
Nuts|The best possible hand on this board.
Offsuit|Two cards of different suits.
Open-ended|A straight draw with eight outs.
Open|Make the first raise before the flop.
Out|A card that improves you to the likely best hand.
Overbet|A bet bigger than the pot.
Overcard|A card higher than anything on the board.
Overpair|A pocket pair higher than the board.
PKO|Progressive knockout: a tournament with growing bounties.
Pocket pair|Two private cards of the same rank.
Polarised|A range of very strong hands and bluffs with little in between.
Pot odds|The price of a call compared with the pot.
Pot-committed|So many chips are in that folding no longer makes sense.
Probe|A turn bet after the raiser checked the flop.
Push or fold|Playing only all-in or fold with a short stack.
Rainbow|A flop with three different suits.
Rake|The fee a casino takes from pots.
Range advantage|Having more equity on average.
Range|All the hands a player could have here.
Re-steal|Going all-in over a late raise.
Risk of ruin|The chance of losing a whole bankroll.
River|The fifth and last shared card.
Satellite|A tournament that pays tickets to a bigger one.
Scare card|A card that makes a strong hand look possible.
Semi-bluff|A bluff with a draw that can still win.
Set|Three of a kind using a pocket pair.
Short stack|Few big blinds left.
Showdown value|A chance to win without betting.
Showdown|Comparing hands after the last bet.
Side pot|A separate pot that an all-in player cannot win.
Slow play|Playing a strong hand quietly to trap someone.
Solver|Software that calculates balanced play.
SPR|Stack-to-pot ratio on the flop.
Squeeze|A re-raise after one player raised and another called.
Station|Short for calling station.
Steal|A late raise meant to win the blinds.
Straddle|An optional extra blind bet before the cards.
Suited|Two cards of the same suit.
TAG|Tight-aggressive: few hands, played hard.
Tell|A habit that gives information away.
Thin value|Betting a hand that is only slightly ahead.
Tilt|Playing badly because of emotion.
Top pair|A pair with the highest card on the board.
Triple barrel|Betting all three streets.
Trips|Three of a kind using one private card and a pair on the board.
Turn|The fourth shared card.
Under the gun|First to act before the flop.
Value bet|A bet that wants a call from a worse hand.
Variance|The swings caused by luck.
VPIP|How often a player chooses to put chips in before the flop.
Wrap|An Omaha straight draw with up to 20 outs.`.split('\n').map(l => l.split('|'));
export const HANDS_LADDER = [['Royal flush', 'As Ks Qs Js Ts', '0.003%', 'Ten to ace in one suit'], ['Straight flush', '9h 8h 7h 6h 5h', '0.03%', 'Five in a row, one suit'], ['Four of a kind', 'Qs Qh Qd Qc 7s', '0.17%', 'All four of one rank'], ['Full house', 'Ks Kh Kd 4c 4s', '2.6%', 'Three of a kind plus a pair'], ['Flush', 'Ad Jd 8d 6d 2d', '3.0%', 'Any five of one suit'], ['Straight', 'Tc 9s 8h 7d 6c', '4.6%', 'Five in a row'], ['Three of a kind', '8s 8h 8d Kc 3s', '4.8%', 'Three of one rank'], ['Two pair', 'As Ah 9c 9d 5s', '23.5%', 'Two different pairs'], ['Pair', 'Jh Jc As 8d 4c', '43.8%', 'Two of one rank'], ['High card', 'Ac Qd 9s 6h 3c', '17.4%', 'None of the above']];
export const CHARS = {
  imani: { n: 'Imani', r: 'The professor', v: 24, p: 20, d: 'Plays good hands hard and folds the rest. Hardest to read.', beat: 'Stay out of her way without a real hand.', tell: 'Almost nothing. She takes longer when a decision is close.' },
  walt: { n: 'Walt', r: 'The rock', v: 13, p: 9, d: 'Waits for premium cards. When he bets, he has it.', beat: 'Steal his blinds. Fold when he raises.', tell: 'His eyebrows jump when he likes his cards.' },
  rosa: { n: 'Rosa', r: 'The storm', v: 34, p: 28, d: 'Attacks weakness and never lets you see cheap cards.', beat: 'Call lighter and let her bluff.', tell: 'Stares straight at you when she is bluffing. Looks out of the window when she is strong.' },
  kenji: { n: 'Kenji', r: 'Full throttle', v: 56, p: 42, d: 'Raises with anything and loves big pots.', beat: 'Wait for a good hand, then let him pay you.', tell: 'Grins when he has nothing.' },
  dez: { n: 'Dez', r: 'The believer', v: 54, p: 7, d: 'Wants to see every river and hates folding.', beat: 'Bet your good hands big. Never bluff him.', tell: 'Glances at his chips the moment he hits something.' }
};
